import os
import uuid
from fastapi import APIRouter, Depends, HTTPException, UploadFile, File, Form, status
from sqlalchemy.orm import Session
from pydantic import BaseModel

from app.core.database import get_db
from app.services.auth_service import get_current_user
from app.services.ai_service import ai_service
from app.models.all_models import User, MedicalRecord
from app.core.config import settings

router = APIRouter()

@router.post("/upload", status_code=status.HTTP_201_CREATED)
async def upload_record(
    patient_id: int = Form(...),
    record_type: str = Form(...), # report, prescription, summary
    file: UploadFile = File(...),
    current_user: User = Depends(get_current_user),
    db: Session = Depends(get_db)
):
    if not current_user.tenant_id:
        raise HTTPException(status_code=400, detail="Tenant context required")
        
    # Enforce RBAC/Targert check: Patients can only upload for themselves. Doctors/Nurses can upload for anyone.
    if current_user.role == "patient" and current_user.id != patient_id:
        raise HTTPException(status_code=403, detail="Not authorized to upload records for this patient")

    # Read content
    contents = await file.read()
    
    # Save file to uploads folder
    tenant_upload_dir = os.path.join(settings.UPLOAD_DIR, f"tenant_{current_user.tenant_id}")
    os.makedirs(tenant_upload_dir, exist_ok=True)
    
    unique_filename = f"{uuid.uuid4()}_{file.filename}"
    file_path = os.path.join(tenant_upload_dir, unique_filename)
    
    with open(file_path, "wb") as f:
        f.write(contents)
        
    # Extract text content for AI Analysis (if text/pdf)
    report_text = ""
    file_ext = os.path.splitext(file.filename.lower())[1]
    
    if file_ext == ".txt":
        report_text = contents.decode("utf-8", errors="ignore")
    elif file_ext == ".pdf":
        try:
            from pypdf import PdfReader
            reader = PdfReader(file_path)
            for page in reader.pages:
                txt = page.extract_text()
                if txt:
                    report_text += txt + "\n"
        except Exception:
             report_text = f"Analyzed PDF Document '{file.filename}'"
    else:
        report_text = f"Analyzed image/attachment '{file.filename}'"

    # Analyze report using AIService
    if report_text.strip():
        analysis = ai_service.analyze_medical_report(report_text)
        summary = analysis.get("patient_friendly_explanation", "Analysis completed.")
    else:
        summary = "No text content extractable from report file."

    # Save to Database
    record = MedicalRecord(
        tenant_id=current_user.tenant_id,
        patient_id=patient_id,
        record_type=record_type,
        file_name=file.filename,
        file_path=file_path,
        summary=summary,
        uploaded_by=current_user.id
    )
    db.add(record)
    db.commit()
    db.refresh(record)

    return {
        "id": record.id,
        "file_name": record.file_name,
        "record_type": record.record_type,
        "summary": record.summary,
        "created_at": record.created_at
    }

@router.get("/patient/{patient_id}")
def get_patient_records(patient_id: int, current_user: User = Depends(get_current_user), db: Session = Depends(get_db)):
    if not current_user.tenant_id:
        raise HTTPException(status_code=400, detail="Tenant context required")
        
    # Enforce check
    if current_user.role == "patient" and current_user.id != patient_id:
        raise HTTPException(status_code=403, detail="Access denied to these patient records")

    records = db.query(MedicalRecord).filter(
        MedicalRecord.patient_id == patient_id, 
        MedicalRecord.tenant_id == current_user.tenant_id
    ).order_by(MedicalRecord.created_at.desc()).all()
    
    return [
        {
            "id": r.id,
            "file_name": r.file_name,
            "record_type": r.record_type,
            "summary": r.summary,
            "created_at": r.created_at,
            "uploaded_by_name": r.uploader.name
        }
        for r in records
    ]
