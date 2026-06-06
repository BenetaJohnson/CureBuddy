import json
import logging
import google.generativeai as genai
from app.core.config import settings

logger = logging.getLogger("curebuddy.ai")

class AIService:
    def __init__(self):
        self.api_key = settings.GEMINI_API_KEY
        self.has_gemini = False
        
        if self.api_key:
            try:
                genai.configure(api_key=self.api_key)
                self.has_gemini = True
                logger.info("Gemini API successfully configured.")
            except Exception as e:
                logger.error(f"Error configuring Gemini API: {e}. Falling back to Medical Mock AI Engine.")
        else:
            logger.warning("No GEMINI_API_KEY found in configuration. Operating in Mock AI Engine mode.")

    def _call_gemini_json(self, prompt: str, system_instruction: str | None = None) -> dict:
        """Helper to invoke Gemini model and expect JSON output."""
        if not self.has_gemini:
            raise ValueError("Gemini API not configured")
        
        try:
            model = genai.GenerativeModel(
                model_name="gemini-1.5-flash",
                generation_config={"response_mime_type": "application/json"},
                system_instruction=system_instruction
            )
            response = model.generate_content(prompt)
            # Clean response text in case formatting markers are present
            text = response.text.strip()
            if text.startswith("```json"):
                text = text.replace("```json", "", 1)
            if text.endswith("```"):
                text = text[:-3].strip()
            
            return json.loads(text)
        except Exception as e:
            logger.error(f"Gemini API invocation error: {e}")
            raise e

    def check_symptoms(self, symptoms: str) -> dict:
        """Analyze symptoms and provide specialist recommendation, triage advice, and warnings."""
        disclaimer = "AI-generated information is educational and should not replace professional medical advice."
        
        if not self.has_gemini:
            # High-fidelity mock symptom responses
            symptoms_lower = symptoms.lower()
            if "chest" in symptoms_lower or "breath" in symptoms_lower or "heart" in symptoms_lower:
                return {
                    "conditions": ["Angina Pectoris", "Myocardial Infarction", "Gastroesophageal Reflux Disease (GERD)"],
                    "severity": "High",
                    "urgency": "Emergency",
                    "specialist": "Cardiologist",
                    "home_care": "Sit upright, stay calm, and avoid physical exertion. Seek immediate transport.",
                    "emergency_indicators": "Chest pressure spreading to arm or jaw, shortness of breath, heavy sweating, lightheadedness.",
                    "disclaimer": disclaimer
                }
            elif "throat" in symptoms_lower or "cough" in symptoms_lower or "fever" in symptoms_lower:
                return {
                    "conditions": ["Streptococcal Pharyngitis", "Acute Viral Pharyngitis", "Influenza"],
                    "severity": "Low to Moderate",
                    "urgency": "Routine Call",
                    "specialist": "General Physician / ENT",
                    "home_care": "Rest, drink warm fluids, gargle with salt water. Over-the-counter pain relievers for fever reduction.",
                    "emergency_indicators": "Difficulty breathing or swallowing, inability to open mouth, high fever lasting over 3 days.",
                    "disclaimer": disclaimer
                }
            else:
                return {
                    "conditions": ["Mild Viral Syndrome", "Stress-related Fatigue", "General Malaise"],
                    "severity": "Low",
                    "urgency": "Self-Care / Monitoring",
                    "specialist": "General Practitioner",
                    "home_care": "Ensure adequate hydration, sleep 8+ hours, eat nutritious light meals.",
                    "emergency_indicators": "Persistent fever, severe localized pain, or progressive worsening of symptoms over 48 hours.",
                    "disclaimer": disclaimer
                }

        system_instruction = (
            "You are an AI-powered clinical assistant triage expert. "
            "Examine patient symptoms and categorize severity (Low, Moderate, High), "
            "urgency (Self-Care, Routine Call, Urgent Care, Emergency), "
            "potential conditions, recommended specialist, home care tips, and emergency indicators. "
            "Structure the output in pure JSON as: "
            "{'conditions': [...], 'severity': '...', 'urgency': '...', 'specialist': '...', 'home_care': '...', 'emergency_indicators': '...'}"
        )
        prompt = f"Patient presents with: {symptoms}"
        
        try:
            res = self._call_gemini_json(prompt, system_instruction)
            res["disclaimer"] = disclaimer
            return res
        except Exception:
            return self.check_symptoms(symptoms) # Fallback to mock

    def get_health_knowledge(self, query: str) -> dict:
        """Provide detailed info on medical terms, causes, and options."""
        if not self.has_gemini:
            # Fallback
            return {
                "explanation": f"Detailed educational summary regarding your inquiry on '{query}'.",
                "symptoms": ["Fatigue", "Discomfort in affected tissues", "Varying secondary symptoms"],
                "causes": ["Genetic predisposition", "Environmental factors", "Lifestyle contributions"],
                "risk_factors": ["Sedentary habits", "Family history", "Age factors"],
                "prevention": ["Healthy diet", "Active lifestyle", "Regular screen checks"],
                "treatments": ["Medical therapy", "Lifestyle adjustments", "Surveillance and follow-ups"]
            }
        
        system_instruction = (
            "You are a medical educator. Provide a comprehensive, easy-to-read explanation "
            "of a disease or medical condition in JSON format: "
            "{'explanation': '...', 'symptoms': [...], 'causes': [...], 'risk_factors': [...], 'prevention': [...], 'treatments': [...]}"
        )
        try:
            return self._call_gemini_json(query, system_instruction)
        except Exception:
            return self.get_health_knowledge(query)

    def explain_medication(self, medication_name: str) -> dict:
        """Provide details about medicine purpose, warnings, and dosage."""
        if not self.has_gemini:
            return {
                "purpose": f"Standard pharmacological treatment query: {medication_name}.",
                "dosage": "Standard dose ranges subject to official prescription.",
                "side_effects": ["Drowsiness", "Mild nausea", "Headaches"],
                "warnings": ["Do not consume alcohol while taking.", "Consult doctor if pregnant."],
                "precautions": "Keep out of reach of children. Store in dry, cool settings."
            }
        
        system_instruction = (
            "You are a pharmacist assistant. Explain a medication details in JSON format: "
            "{'purpose': '...', 'dosage': '...', 'side_effects': [...], 'warnings': [...], 'precautions': '...'}"
        )
        try:
            return self._call_gemini_json(medication_name, system_instruction)
        except Exception:
            return self.explain_medication(medication_name)

    def analyze_medical_report(self, report_text: str) -> dict:
        """Summarize and explain complex blood panel or diagnostic scans."""
        if not self.has_gemini:
            return {
                "summary": "The uploaded medical profile indicates standard chemical markers, with minor fluctuations.",
                "abnormalities": ["Slightly elevated glucose", "Hemoglobin within lower boundary"],
                "key_metrics": {"Glucose": "105 mg/dL (Elevated)", "Hemoglobin": "12.1 g/dL (Normal-Low)", "WBC": "6,500/uL (Normal)"},
                "patient_friendly_explanation": "Your blood cells and count metrics are looking healthy. The slightly higher sugar levels suggest focusing on reduced carbohydrate intake."
            }

        system_instruction = (
            "You are an expert radiologist and laboratory technician AI. "
            "Analyze the report text and summarize results in patient-friendly terms. Output format JSON: "
            "{'summary': '...', 'abnormalities': [...], 'key_metrics': {...}, 'patient_friendly_explanation': '...'}"
        )
        try:
            return self._call_gemini_json(report_text, system_instruction)
        except Exception:
            return self.analyze_medical_report(report_text)

    def clinical_assistant(self, query: str, history_context: list[str]) -> dict:
        """Doctor assistant providing clinical reference, differential diagnosis, and suggestions."""
        if not self.has_gemini:
            return {
                "differential_diagnoses": ["Essential Hypertension", "Secondary Renovascular Hypertension", "White-coat Hypertension"],
                "guideline_lookups": "ACC/AHA 2017 Guidelines suggest blood pressure readings exceeding 130/80 mmHg qualify as Stage 1 Hypertension.",
                "clinical_references": ["JNC 8 Report on High Blood Pressure Management", "AHA Guidelines, Section 4.2"],
                "decision_support_advice": "Confirm blood pressure measurement across 2 distinct visits. Recommend 3 months lifestyle modifications before active pharmacology."
            }

        context_str = "\n".join(history_context)
        system_instruction = (
            "You are a clinical decision support system. Analyze the clinical prompt and medical history "
            "to return differential diagnoses, treatment references, and cited guidelines. "
            "Ensure the output is clean JSON format: "
            "{'differential_diagnoses': [...], 'guideline_lookups': '...', 'clinical_references': [...], 'decision_support_advice': '...'}"
        )
        prompt = f"Context history:\n{context_str}\n\nClinical question: {query}"
        try:
            return self._call_gemini_json(prompt, system_instruction)
        except Exception:
            return self.clinical_assistant(query, history_context)

    def student_tutor(self, query: str, mode: str) -> dict:
        """Medical education helper with varying complexity settings (Beginner, Intermediate, Advanced)."""
        if not self.has_gemini:
            return {
                "topic": query,
                "complexity_mode": mode,
                "educational_content": f"Structured material for {mode} students detailing '{query}'. It breaks down basic systems and physiological components.",
                "clinical_correlation": "Understands pathophysiology through typical organ system failures.",
                "review_questions": ["What is the primary vascular pathway?", "Identify key cellular controllers."]
            }

        system_instruction = (
            f"You are a medical tutor explaining academic concepts to students at {mode} level. "
            "Provide the output in pure JSON format: "
            "{'topic': '...', 'complexity_mode': '...', 'educational_content': '...', 'clinical_correlation': '...', 'review_questions': [...]}"
        )
        try:
            return self._call_gemini_json(query, system_instruction)
        except Exception:
            return self.student_tutor(query, mode)

    def simulate_case_patient(self, chat_history: list[dict], message: str) -> dict:
        """AI acts as a patient during a student interview simulator, evaluating performance."""
        # Check if the user is asking for performance evaluation
        is_evaluation = any(keyword in message.lower() for keyword in ["evaluate", "grade", "score", "done", "feedback"])
        
        if not self.has_gemini:
            if is_evaluation:
                return {
                    "is_patient_reply": False,
                    "patient_message": "",
                    "evaluation": {
                        "score": 85,
                        "positive_points": ["Polite introduction", "Asked about pain duration", "Enquired about radiation of pain"],
                        "gaps_identified": ["Missed asking about drug allergies", "Failed to ask about family history of CAD"],
                        "overall_feedback": "Excellent diagnostic flow. Focus on comprehensive risk profiling."
                    }
                }
            return {
                "is_patient_reply": True,
                "patient_message": "Yes doctor, I've had this deep crushing chest pain for about 2 hours. It feels heavy, like someone is sitting on my chest.",
                "evaluation": None
            }

        if is_evaluation:
            system_instruction = (
                "You are a clinical supervisor grading a medical student's interview. "
                "Evaluate their conversational flow, questions asked, differential analysis and bedside manners. "
                "Return the analysis as JSON: "
                "{'score': 0-100, 'positive_points': [...], 'gaps_identified': [...], 'overall_feedback': '...'}"
            )
            prompt = f"Transcript of the interview:\n{json.dumps(chat_history)}"
            try:
                eval_res = self._call_gemini_json(prompt, system_instruction)
                return {
                    "is_patient_reply": False,
                    "patient_message": "",
                    "evaluation": eval_res
                }
            except Exception:
                return self.simulate_case_patient(chat_history, message) # Fallback to mock

        # Standard Patient reply
        system_instruction = (
            "You are simulating a 58-year-old patient named Arthur who has sudden onset of chest pain. "
            "Answer the student's questions in a realistic, non-technical, slightly anxious patient voice. "
            "Give clues only if asked. Keep replies relatively concise. "
            "Structure as JSON: {'patient_message': '...'}"
        )
        history_str = json.dumps(chat_history[-5:]) # Last 5 messages
        prompt = f"Student says: {message}\nPast history: {history_str}"
        try:
            rep = self._call_gemini_json(prompt, system_instruction)
            return {
                "is_patient_reply": True,
                "patient_message": rep.get("patient_message", "I don't know, doctor. My chest just really hurts."),
                "evaluation": None
            }
        except Exception:
            return self.simulate_case_patient(chat_history, message)

    def generate_quiz(self, topic: str, count: int = 3) -> list[dict]:
        """Generate clinical MCQs, case scenarios, and answers."""
        if not self.has_gemini:
            return [
                {
                    "type": "MCQ",
                    "question": f"Which of the following is the primary indicator of acute cellular distress in relation to {topic}?",
                    "options": ["Increased anaerobic respiration", "Reduced lysosomal permeability", "Cellular hypertrophy", "Decreased protein synthesis"],
                    "correct_option": 0,
                    "explanation": "Anaerobic glycolysis increases to maintain ATP synthesis when oxygen is depleted."
                },
                {
                    "type": "Case Study",
                    "question": f"A 45-year-old patient presents with symptoms related to {topic}. Initial diagnostics indicate systemic metabolic acidosis. What is the immediate target mechanism?",
                    "options": ["Sodium-potassium pump stabilization", "Bicarbonate therapy and perfusion support", "Calcium channel blockade", "High-volume saline infusion"],
                    "correct_option": 1,
                    "explanation": "Correcting the underlying perfusion deficit and adjusting bicarbonate stabilizes the acid-base balance."
                }
            ]

        system_instruction = (
            "You are a medical examiner. Create high-yield medical school questions (MCQ/Case Study format) "
            "on the given topic. Output a list of JSON objects: "
            "[ {'type': 'MCQ/Case Study', 'question': '...', 'options': ['A', 'B', 'C', 'D'], 'correct_option': 0-3, 'explanation': '...' } ]"
        )
        prompt = f"Topic: {topic}, Question Count: {count}"
        try:
            res = self._call_gemini_json(prompt, system_instruction)
            if isinstance(res, list):
                return res
            elif isinstance(res, dict) and "questions" in res:
                return res["questions"]
            return [res]
        except Exception:
            return self.generate_quiz(topic, count)

    def generate_flashcards(self, topic: str) -> list[dict]:
        """Generate medical flashcards with front (question/structure) and back (answer/details)."""
        if not self.has_gemini:
            return [
                {"front": f"Primary functional unit of {topic}", "back": "Nephron (if renal), Alveolus (if respiratory), Osteon (if bone), etc."},
                {"front": f"Key enzyme in {topic} pathway", "back": "Rate-limiting enzyme that catalyzes key biochemical steps."},
                {"front": f"Major clinical presentation of {topic} malfunction", "back": "Systemic congestion, tissue swelling, or endocrine disruption."}
            ]

        system_instruction = (
            "You are a medical school tutor. Create Revision flashcards (Front/Back) "
            "for the given topic in a JSON list format: "
            "[ {'front': '...', 'back': '...' } ]"
        )
        try:
            res = self._call_gemini_json(topic, system_instruction)
            if isinstance(res, list):
                return res
            elif isinstance(res, dict) and "flashcards" in res:
                return res["flashcards"]
            return [res]
        except Exception:
            return self.generate_flashcards(topic)

    def generate_draft_prescription(self, symptoms: str, notes: str) -> dict:
        """Create draft prescriptions for doctors review."""
        if not self.has_gemini:
            return {
                "medications": [
                    {"name": "Amoxicillin 500mg", "dosage": "1 tablet three times daily", "duration": "7 days"},
                    {"name": "Paracetamol 500mg", "dosage": "1-2 tablets every 6 hours as needed for fever", "duration": "3 days"}
                ],
                "instructions": "Drink plenty of water. Complete the full course of antibiotics.",
                "follow_up": "Return in 7 days if symptoms persist or worsen."
            }

        system_instruction = (
            "You are a doctor's clinical assistant. Draft a prescription list for doctor approval "
            "based on the patient's symptoms and notes in JSON format: "
            "{'medications': [{'name': '...', 'dosage': '...', 'duration': '...'}], 'instructions': '...', 'follow_up': '...'}"
        )
        prompt = f"Patient symptoms: {symptoms}\nDoctor notes: {notes}"
        try:
            return self._call_gemini_json(prompt, system_instruction)
        except Exception:
            return self.generate_draft_prescription(symptoms, notes)
        
ai_service = AIService()
