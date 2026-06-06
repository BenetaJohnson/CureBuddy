from datetime import datetime
from sqlalchemy.orm import Session
from fastapi import HTTPException
from app.models.all_models import Appointment, User, DoctorProfile
from app.services.ai_service import ai_service

class AppointmentService:
    @staticmethod
    def get_doctors(db: Session, tenant_id: int, specialty: str | None = None) -> list[dict]:
        query = db.query(User).join(DoctorProfile).filter(User.role == "doctor", User.tenant_id == tenant_id)
        if specialty:
            query = query.filter(DoctorProfile.specialty.ilike(f"%{specialty}%"))
        
        doctors = query.all()
        result = []
        for doc in doctors:
            result.append({
                "id": doc.id,
                "name": doc.name,
                "email": doc.email,
                "specialty": doc.doctor_profile.specialty,
                "license_number": doc.doctor_profile.license_number,
                "bio": doc.doctor_profile.bio,
                "availability": doc.doctor_profile.availability,
                "consultation_fee": doc.doctor_profile.consultation_fee,
                "location": doc.doctor_profile.location
            })
        return result

    @staticmethod
    def book_appointment(db: Session, tenant_id: int, patient_id: int, doctor_id: int, appointment_time: datetime, symptoms: str | None = None, notes: str | None = None) -> Appointment:
        # Verify doctor exists and has doctor role
        doctor = db.query(User).filter(User.id == doctor_id, User.role == "doctor", User.tenant_id == tenant_id).first()
        if not doctor:
            raise HTTPException(status_code=404, detail="Doctor not found in this organization")

        # Basic double-booking check
        existing = db.query(Appointment).filter(
            Appointment.doctor_id == doctor_id,
            Appointment.appointment_time == appointment_time,
            Appointment.status != "cancelled"
        ).first()
        if existing:
            raise HTTPException(status_code=400, detail="Doctor is already booked at this time slot")

        appointment = Appointment(
            tenant_id=tenant_id,
            patient_id=patient_id,
            doctor_id=doctor_id,
            appointment_time=appointment_time,
            symptoms=symptoms,
            notes=notes,
            status="scheduled"
        )
        db.add(appointment)
        db.commit()
        db.refresh(appointment)
        return appointment

    @staticmethod
    def cancel_appointment(db: Session, tenant_id: int, appointment_id: int, user_id: int, role: str) -> Appointment:
        query = db.query(Appointment).filter(Appointment.id == appointment_id, Appointment.tenant_id == tenant_id)
        
        # Enforce tenancy checks based on role
        if role == "patient":
            query = query.filter(Appointment.patient_id == user_id)
        elif role == "doctor":
            query = query.filter(Appointment.doctor_id == user_id)
            
        appointment = query.first()
        if not appointment:
            raise HTTPException(status_code=404, detail="Appointment not found")
            
        appointment.status = "cancelled"
        db.commit()
        db.refresh(appointment)
        return appointment

    @staticmethod
    def reschedule_appointment(db: Session, tenant_id: int, appointment_id: int, patient_id: int, new_time: datetime) -> Appointment:
        appointment = db.query(Appointment).filter(
            Appointment.id == appointment_id,
            Appointment.tenant_id == tenant_id,
            Appointment.patient_id == patient_id
        ).first()
        if not appointment:
            raise HTTPException(status_code=404, detail="Appointment not found")

        # Double booking check
        existing = db.query(Appointment).filter(
            Appointment.doctor_id == appointment.doctor_id,
            Appointment.appointment_time == new_time,
            Appointment.status != "cancelled"
        ).first()
        if existing:
             raise HTTPException(status_code=400, detail="Doctor is booked at this time slot")

        appointment.appointment_time = new_time
        appointment.status = "scheduled"
        db.commit()
        db.refresh(appointment)
        return appointment

    @staticmethod
    def match_doctor_by_symptoms(db: Session, tenant_id: int, symptoms: str) -> list[dict]:
        """Triage symptoms using AI and find doctors matching the suggested specialty."""
        triage = ai_service.check_symptoms(symptoms)
        specialist_type = triage.get("specialist", "General Medicine")
        
        # Search doctors in organization
        all_docs = AppointmentService.get_doctors(db, tenant_id)
        
        # Simple string-matching ranking
        matches = []
        for doc in all_docs:
            score = 0
            if specialist_type.lower() in doc["specialty"].lower() or doc["specialty"].lower() in specialist_type.lower():
                score += 10
            # Additional matches for general fallback
            if "general" in doc["specialty"].lower() and "general" in specialist_type.lower():
                score += 5
                
            matches.append((score, doc))
            
        # Sort by score desc
        matches.sort(key=lambda x: x[0], reverse=True)
        
        return [
            {
                "doctor": item[1],
                "match_score": item[0],
                "reason": f"Recommended based on AI match with specialist category: '{specialist_type}'"
            }
            for item in matches
        ]
