from fastapi import APIRouter, Depends, HTTPException
from pydantic import BaseModel
from typing import Any

from app.services.auth_service import get_current_user, RoleChecker
from app.services.ai_service import ai_service
from app.models.all_models import User

router = APIRouter()

# Schemas
class SymptomCheckRequest(BaseModel):
    symptoms: str

class KnowledgeQueryRequest(BaseModel):
    query: str

class MedicationExplainRequest(BaseModel):
    name: str

class ClinicalAssistRequest(BaseModel):
    query: str
    history_context: list[str] = []

class TutorRequest(BaseModel):
    query: str
    mode: str = "Intermediate" # Beginner, Intermediate, Advanced

class PatientSimulationRequest(BaseModel):
    chat_history: list[dict]
    message: str

class QuizRequest(BaseModel):
    topic: str
    count: int = 3

class FlashcardsRequest(BaseModel):
    topic: str

class PrescriptionDraftRequest(BaseModel):
    symptoms: str
    notes: str

@router.post("/symptoms")
def check_symptoms(req: SymptomCheckRequest, current_user: User = Depends(get_current_user)):
    return ai_service.check_symptoms(req.symptoms)

@router.post("/knowledge")
def get_health_knowledge(req: KnowledgeQueryRequest, current_user: User = Depends(get_current_user)):
    return ai_service.get_health_knowledge(req.query)

@router.post("/medication")
def explain_medication(req: MedicationExplainRequest, current_user: User = Depends(get_current_user)):
    return ai_service.explain_medication(req.name)

@router.post("/clinical-assist")
def clinical_assistant(req: ClinicalAssistRequest, current_user: User = Depends(RoleChecker(["doctor"]))):
    return ai_service.clinical_assistant(req.query, req.history_context)

@router.post("/tutor")
def student_tutor(req: TutorRequest, current_user: User = Depends(RoleChecker(["student", "doctor"]))):
    return ai_service.student_tutor(req.query, req.mode)

@router.post("/simulate-patient")
def simulate_case_patient(req: PatientSimulationRequest, current_user: User = Depends(RoleChecker(["student", "doctor"]))):
    return ai_service.simulate_case_patient(req.chat_history, req.message)

@router.post("/quiz")
def generate_quiz(req: QuizRequest, current_user: User = Depends(RoleChecker(["student", "doctor"]))):
    return ai_service.generate_quiz(req.topic, req.count)

@router.post("/flashcards")
def generate_flashcards(req: FlashcardsRequest, current_user: User = Depends(RoleChecker(["student", "doctor"]))):
    return ai_service.generate_flashcards(req.topic)

@router.post("/prescription-draft")
def generate_draft_prescription(req: PrescriptionDraftRequest, current_user: User = Depends(RoleChecker(["doctor"]))):
    return ai_service.generate_draft_prescription(req.symptoms, req.notes)
