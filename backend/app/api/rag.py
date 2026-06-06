import os
import uuid
from fastapi import APIRouter, Depends, HTTPException, UploadFile, File, Form, status
from sqlalchemy.orm import Session
from pydantic import BaseModel

from app.core.database import get_db
from app.services.auth_service import get_current_user, RoleChecker
from app.services.rag_service import rag_service
from app.models.all_models import User, DocumentIndex
from app.core.config import settings

router = APIRouter()

class RAGQueryRequest(BaseModel):
    query: str

@router.post("/upload", status_code=status.HTTP_201_CREATED)
async def upload_guideline(
    document_type: str = Form(...), # guideline, protocol, textbook, sop, paper
    file: UploadFile = File(...),
    current_user: User = Depends(RoleChecker(["org_admin", "doctor", "super_admin"])),
    db: Session = Depends(get_db)
):
    if not current_user.tenant_id:
        raise HTTPException(status_code=400, detail="Tenant context required")

    # Read and save file
    contents = await file.read()
    
    tenant_upload_dir = os.path.join(settings.UPLOAD_DIR, f"tenant_{current_user.tenant_id}_guidelines")
    os.makedirs(tenant_upload_dir, exist_ok=True)
    
    unique_filename = f"{uuid.uuid4()}_{file.filename}"
    file_path = os.path.join(tenant_upload_dir, unique_filename)
    
    with open(file_path, "wb") as f:
        f.write(contents)
        
    try:
        doc_index = rag_service.add_document(
            db=db,
            tenant_id=current_user.tenant_id,
            file_name=file.filename,
            file_path=file_path,
            document_type=document_type
        )
        return {
            "id": doc_index.id,
            "file_name": doc_index.file_name,
            "document_type": doc_index.document_type,
            "summary": doc_index.summary,
            "created_at": doc_index.created_at
        }
    except Exception as e:
        # Cleanup file if error occurs
        if os.path.exists(file_path):
             os.remove(file_path)
        raise HTTPException(status_code=500, detail=f"RAG Indexing failed: {e}")

@router.post("/query")
def query_guidelines(req: RAGQueryRequest, current_user: User = Depends(get_current_user)):
    if not current_user.tenant_id:
        raise HTTPException(status_code=400, detail="Tenant context required")
    return rag_service.rag_answer(current_user.tenant_id, req.query)

@router.get("/documents")
def list_documents(current_user: User = Depends(get_current_user), db: Session = Depends(get_db)):
    if not current_user.tenant_id:
        raise HTTPException(status_code=400, detail="Tenant context required")
        
    docs = db.query(DocumentIndex).filter(DocumentIndex.tenant_id == current_user.tenant_id).order_by(DocumentIndex.created_at.desc()).all()
    return [
        {
            "id": d.id,
            "file_name": d.file_name,
            "document_type": d.document_type,
            "summary": d.summary,
            "created_at": d.created_at
        }
        for d in docs
    ]
