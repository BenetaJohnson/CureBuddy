from fastapi import APIRouter, Depends, HTTPException, status
from sqlalchemy.orm import Session
from pydantic import BaseModel
from datetime import datetime
from typing import Any

from app.core.database import get_db
from app.services.auth_service import get_current_user, RoleChecker
from app.services.appointment_service import AppointmentService
from app.models.all_models import User, Appointment, ConsultationSession

router = APIRouter()

# Schemas
class BookAppointmentRequest(BaseModel):
    doctor_id: int
    appointment_time: str # YYYY-MM-DD HH:MM
    symptoms: str | None = None
    notes: str | None = None

class RescheduleRequest(BaseModel):
    new_time: str # YYYY-MM-DD HH:MM

class DoctorMatchRequest(BaseModel):
    symptoms: str

class ChatMessage(BaseModel):
    sender: str
    message: str

class ClinicalNotesRequest(BaseModel):
    notes: str

class PrescriptionDraftRequest(BaseModel):
    draft: str

@router.get("/doctors")
def list_doctors(specialty: str | None = None, current_user: User = Depends(get_current_user), db: Session = Depends(get_db)):
    if not current_user.tenant_id:
        raise HTTPException(status_code=400, detail="Tenant context required")
    return AppointmentService.get_doctors(db, current_user.tenant_id, specialty)

@router.get("/my-appointments")
def list_my_appointments(current_user: User = Depends(get_current_user), db: Session = Depends(get_db)):
    if current_user.role == "patient":
        appointments = db.query(Appointment).filter(Appointment.patient_id == current_user.id).order_by(Appointment.appointment_time.asc()).all()
    elif current_user.role == "doctor":
        appointments = db.query(Appointment).filter(Appointment.doctor_id == current_user.id).order_by(Appointment.appointment_time.asc()).all()
    elif current_user.role in ["org_admin", "nurse"]:
        appointments = db.query(Appointment).filter(Appointment.tenant_id == current_user.tenant_id).order_by(Appointment.appointment_time.asc()).all()
    else:
        appointments = []
        
    res = []
    for app in appointments:
        res.append({
            "id": app.id,
            "patient_id": app.patient_id,
            "patient_name": app.patient.name,
            "doctor_id": app.doctor_id,
            "doctor_name": app.doctor.name,
            "doctor_specialty": app.doctor.doctor_profile.specialty if app.doctor.doctor_profile else "General Practitioner",
            "appointment_time": app.appointment_time,
            "status": app.status,
            "symptoms": app.symptoms,
            "notes": app.notes
        })
    return res

@router.post("/book", status_code=status.HTTP_201_CREATED)
def book_appointment(req: BookAppointmentRequest, current_user: User = Depends(get_current_user), db: Session = Depends(get_db)):
    if current_user.role != "patient":
        raise HTTPException(status_code=403, detail="Only patients can book appointments")
    if not current_user.tenant_id:
        raise HTTPException(status_code=400, detail="Tenant context required")

    try:
        parsed_time = datetime.strptime(req.appointment_time, "%Y-%m-%d %H:%M")
    except ValueError:
        raise HTTPException(status_code=400, detail="Invalid time format. Use YYYY-MM-DD HH:MM")

    app = AppointmentService.book_appointment(
        db=db,
        tenant_id=current_user.tenant_id,
        patient_id=current_user.id,
        doctor_id=req.doctor_id,
        appointment_time=parsed_time,
        symptoms=req.symptoms,
        notes=req.notes
    )
    return {
        "id": app.id,
        "appointment_time": app.appointment_time,
        "status": app.status,
        "doctor_id": app.doctor_id
    }

@router.post("/match-doctors")
def match_doctors(req: DoctorMatchRequest, current_user: User = Depends(get_current_user), db: Session = Depends(get_db)):
    if not current_user.tenant_id:
        raise HTTPException(status_code=400, detail="Tenant context required")
    return AppointmentService.match_doctor_by_symptoms(db, current_user.tenant_id, req.symptoms)

@router.put("/cancel/{appointment_id}")
def cancel_appointment(appointment_id: int, current_user: User = Depends(get_current_user), db: Session = Depends(get_db)):
    if not current_user.tenant_id:
        raise HTTPException(status_code=400, detail="Tenant context required")
    app = AppointmentService.cancel_appointment(
        db=db,
        tenant_id=current_user.tenant_id,
        appointment_id=appointment_id,
        user_id=current_user.id,
        role=current_user.role
    )
    return {"id": app.id, "status": app.status}

@router.put("/reschedule/{appointment_id}")
def reschedule_appointment(appointment_id: int, req: RescheduleRequest, current_user: User = Depends(get_current_user), db: Session = Depends(get_db)):
    if current_user.role != "patient":
        raise HTTPException(status_code=403, detail="Only patients can reschedule appointments")
    if not current_user.tenant_id:
        raise HTTPException(status_code=400, detail="Tenant context required")

    try:
        parsed_time = datetime.strptime(req.new_time, "%Y-%m-%d %H:%M")
    except ValueError:
        raise HTTPException(status_code=400, detail="Invalid time format. Use YYYY-MM-DD HH:MM")

    app = AppointmentService.reschedule_appointment(
        db=db,
        tenant_id=current_user.tenant_id,
        appointment_id=appointment_id,
        patient_id=current_user.id,
        new_time=parsed_time
    )
    return {"id": app.id, "appointment_time": app.appointment_time, "status": app.status}

# TELEMEDICINE / CONSULTATION ROUTES

@router.get("/session/{appointment_id}")
def get_consultation_session(appointment_id: int, current_user: User = Depends(get_current_user), db: Session = Depends(get_db)):
    appointment = db.query(Appointment).filter(Appointment.id == appointment_id).first()
    if not appointment:
        raise HTTPException(status_code=404, detail="Appointment not found")
        
    # Check if participant matches current user or admin
    if current_user.role not in ["super_admin", "org_admin", "nurse"]:
        if appointment.patient_id != current_user.id and appointment.doctor_id != current_user.id:
            raise HTTPException(status_code=403, detail="Access denied to this consultation session")

    session = db.query(ConsultationSession).filter(ConsultationSession.appointment_id == appointment_id).first()
    if not session:
        # Create session dynamically on access
        session = ConsultationSession(
            appointment_id=appointment_id,
            tenant_id=appointment.tenant_id,
            chat_transcript=[],
            video_duration=0,
            status="active"
        )
        db.add(session)
        db.commit()
        db.refresh(session)
        
    return {
        "id": session.id,
        "appointment_id": session.appointment_id,
        "chat_transcript": session.chat_transcript or [],
        "video_duration": session.video_duration,
        "status": session.status,
        "clinical_notes": session.clinical_notes,
        "prescription_draft": session.prescription_draft,
        "prescription_approved": session.prescription_approved
    }

@router.post("/session/{appointment_id}/chat")
def send_chat_message(appointment_id: int, msg: ChatMessage, current_user: User = Depends(get_current_user), db: Session = Depends(get_db)):
    session = db.query(ConsultationSession).filter(ConsultationSession.appointment_id == appointment_id).first()
    if not session:
        raise HTTPException(status_code=404, detail="Consultation session not found")
        
    # Validation
    if current_user.role not in ["patient", "doctor"]:
         raise HTTPException(status_code=403, detail="Only patients and doctors can chat")
         
    # Append message
    transcript = list(session.chat_transcript or [])
    transcript.append({
        "sender": msg.sender,
        "message": msg.message,
        "timestamp": datetime.utcnow().isoformat()
    })
    
    session.chat_transcript = transcript
    db.commit()
    db.refresh(session)
    return session.chat_transcript

@router.put("/session/{appointment_id}/notes")
def update_clinical_notes(appointment_id: int, req: ClinicalNotesRequest, current_user: User = Depends(RoleChecker(["doctor"])), db: Session = Depends(get_db)):
    session = db.query(ConsultationSession).filter(ConsultationSession.appointment_id == appointment_id).first()
    if not session:
        raise HTTPException(status_code=404, detail="Session not found")
        
    session.clinical_notes = req.notes
    db.commit()
    db.refresh(session)
    return {"status": "success", "clinical_notes": session.clinical_notes}

@router.put("/session/{appointment_id}/prescription")
def update_prescription_draft(appointment_id: int, req: PrescriptionDraftRequest, current_user: User = Depends(RoleChecker(["doctor"])), db: Session = Depends(get_db)):
    session = db.query(ConsultationSession).filter(ConsultationSession.appointment_id == appointment_id).first()
    if not session:
         raise HTTPException(status_code=404, detail="Session not found")
         
    session.prescription_draft = req.draft
    session.prescription_approved = False # Require approval again if modified
    db.commit()
    db.refresh(session)
    return {"status": "success", "prescription_draft": session.prescription_draft}

@router.put("/session/{appointment_id}/approve-prescription")
def approve_prescription(appointment_id: int, current_user: User = Depends(RoleChecker(["doctor"])), db: Session = Depends(get_db)):
    session = db.query(ConsultationSession).filter(ConsultationSession.appointment_id == appointment_id).first()
    if not session:
        raise HTTPException(status_code=404, detail="Session not found")
        
    session.prescription_approved = True
    session.status = "completed"
    
    # Mark appointment status as completed
    appointment = db.query(Appointment).filter(Appointment.id == appointment_id).first()
    if appointment:
        appointment.status = "completed"
        
    db.commit()
    return {"status": "completed", "prescription_approved": True}
