# CureBuddy: AI-Powered Healthcare Intelligence SaaS Platform

CureBuddy is a modern, production-ready, multi-tenant healthcare SaaS platform designed for Patients, Doctors, Medical Students, and Hospital Administrators. 

It integrates clinical diagnostics, medical research paper RAG storage, interactive academic tutors, patient chat simulators, and WebRTC telemedicine consults with role-based dashboard controls.

---

## 🏗️ SYSTEM ARCHITECTURE

CureBuddy follows a clean **Service-Repository** pattern separating API routes, business logic services, and database adapters.

```mermaid
graph TD
    User([User Web Client]) -->|HTTPS / WSS| FE[Next.js 15 App]
    FE -->|JSON API Requests| BE[FastAPI Gateway]
    
    subgraph FastAPI Backend
        BE -->|JWT Verification & RBAC| Security[Security Interceptor]
        Security -->|Route Resolvers| API[API Routing Layers]
        API -->|Isolated Queries| Repos[Repository Layer]
        API -->|Business Tasks| Services[Service Layer]
        
        Services -->|RAG Embedding / FAISS| FAISS[FAISS Vector Store]
        Services -->|Query Prompts| Gemini[Google Gemini 1.5 API]
        Services -->|Data Persistence| DB[(SQLite / PostgreSQL Database)]
    end
    
    subgraph Multi-Tenant Sandboxed Storage
        FAISS -.->|Isolated Indices| idx_files[data/indices/tenant_id.index]
        DB -.->|RLS Row Filters| tbl_data[Table rows with tenant_id]
    end
```

---

## 📊 DATABASE SCHEMA DESIGN

The database is built on SQLAlchemy and is fully ready to scale to PostgreSQL. Tenant data is isolated at the row level via the `tenant_id` foreign key.

```mermaid
erDiagram
    TENANTS {
        int id PK
        string name
        string domain
        string tenant_type
        string subscription
        string status
        datetime created_at
    }
    USERS {
        int id PK
        string email
        string password_hash
        string name
        string role
        boolean is_active
        int tenant_id FK
    }
    PATIENT_PROFILES {
        int id PK
        int user_id FK
        string date_of_birth
        string gender
        string blood_group
        text history_notes
    }
    DOCTOR_PROFILES {
        int id PK
        int user_id FK
        string specialty
        string license_number
        text bio
        json availability
        float consultation_fee
        string location
    }
    APPOINTMENTS {
        int id PK
        int tenant_id FK
        int patient_id FK
        int doctor_id FK
        datetime appointment_time
        string status
        text symptoms
        text notes
    }
    MEDICAL_RECORDS {
        int id PK
        int tenant_id FK
        int patient_id FK
        string record_type
        string file_name
        string file_path
        text summary
        int uploaded_by FK
    }
    DOCUMENT_INDICES {
        int id PK
        int tenant_id FK
        string file_name
        string file_path
        string faiss_index_path
        string document_type
        text summary
    }
    CONSULTATION_SESSIONS {
        int id PK
        int appointment_id FK
        int tenant_id FK
        json chat_transcript
        int video_duration
        string status
        text clinical_notes
        text prescription_draft
        boolean prescription_approved
    }

    TENANTS ||--o{ USERS : "contains"
    TENANTS ||--o{ APPOINTMENTS : "has"
    TENANTS ||--o{ MEDICAL_RECORDS : "owns"
    TENANTS ||--o{ DOCUMENT_INDICES : "stores"
    
    USERS ||--|| PATIENT_PROFILES : "extends"
    USERS ||--|| DOCTOR_PROFILES : "extends"
    USERS ||--o{ APPOINTMENTS : "attends as patient/doctor"
    
    APPOINTMENTS ||--|| CONSULTATION_SESSIONS : "spawns"
```

---

## 🔄 TELEMEDICINE INTERACTION SEQUENCE

This sequence diagram outlines a patient initiating a telemedicine session, chatting with a physician, triggering the AI prescription writer, and having the physician approve it.

```mermaid
sequenceDiagram
    autonumber
    actor Patient
    actor Doctor
    participant FE as Next.js Web App
    participant BE as FastAPI Backend
    participant Gemini as Gemini API
    
    Patient->>FE: Click "Start Consult" on scheduled slot
    FE->>BE: GET /api/appointments/session/{id}
    BE-->>FE: Return active ConsultationSession
    FE->>FE: Initialize WebRTC Simulator cam/audio links
    
    Patient->>FE: Send message "I feel chest congestion"
    FE->>BE: POST /api/appointments/session/{id}/chat
    BE-->>FE: Sync chat log transcript to Doctor screen
    
    Doctor->>FE: Click "Draft Prescription"
    FE->>BE: POST /api/ai/prescription-draft {symptoms, doctor_notes}
    BE->>Gemini: Prompt: Draft medications based on criteria
    Gemini-->>BE: Return JSON list of medications & dosages
    BE-->>FE: Return prescription draft text to Editor
    
    Doctor->>FE: Edit & Click "Verify & Approve"
    FE->>BE: PUT /api/appointments/session/{id}/approve-prescription {prescDraft}
    BE-->>FE: Lock session, mark appointment complete
    FE-->>Patient: Display approved prescription list
```

---

## 🔌 API REFERENCE MAP

All API requests expect JWT Bearer tokens in headers: `Authorization: Bearer <token>`.

### Authentication & Tenant Management
- `POST /api/auth/register-tenant`: Creates a new tenant organization (Hospital, Clinic, College).
- `POST /api/auth/register-user`: Creates a user profile matching a role (`patient`, `doctor`, `student`, `org_admin`).
- `POST /api/auth/login`: Validates credentials, returns JWT session and user metadata.
- `GET /api/auth/me`: Fetches profile of the active token session.
- `GET /api/tenants/`: Lists all registered organizations (Super Admin access required).

### Appointment Schedules & Telehealth
- `GET /api/appointments/doctors`: Returns registered physicians, filterable by specialty.
- `POST /api/appointments/book`: Books a date-time slot for consultation.
- `GET /api/appointments/my-appointments`: Lists upcoming bookings for the active user.
- `GET /api/appointments/session/{id}`: Connects patient/physician WebRTC room logs.
- `POST /api/appointments/session/{id}/chat`: Synchronizes real-time consultation chats.
- `PUT /api/appointments/session/{id}/approve-prescription`: Doctor locks diagnostic logs and approves draft.

### Medical Document RAG & Lab Records
- `POST /api/records/upload`: Patients upload blood sheets/PDFs; triggers AI summary analyzer.
- `GET /api/records/patient/{patient_id}`: Doctors retrieve patient chemical profiles and scans.
- `POST /api/rag/upload`: Admin indexes clinical guidelines PDF or textbooks into the tenant's FAISS index.
- `POST /api/rag/query`: Searches organization indices and yields cited context summaries.

### Diagnostic AI Assistant & Tutor
- `POST /api/ai/symptoms`: Triages input symptoms and outputs matching conditions, severity and recommended specialists.
- `POST /api/ai/knowledge`: Queries health conditions (causes, risk factors, prevention).
- `POST /api/ai/medication`: Explains pharmaceutical purposes, warning, and precautions.
- `POST /api/ai/tutor`: Medical tutor explaining concepts (Beginner, Intermediate, Advanced complexity).
- `POST /api/ai/simulate-patient`: Conducts patient Arthur interview chats and issues performance report cards.
- `POST /api/ai/quiz`: Generates MCQs and case studies with review explanations.

---

## 🚀 DEPLOYMENT & DEVELOPMENT INSTALLATION

### Local Development Setup

#### 1. Backend Setup
```bash
cd backend
# Create virtual environment
python -m venv venv
venv\Scripts\activate
# Install requirements
pip install -r requirements.txt
# Run local dev server
uvicorn app.main:app --reload --host 127.0.0.1 --port 8000
```

#### 2. Frontend Setup
```bash
cd frontend
# Install node packages
npm install
# Run Next.js server
npm run dev
```
Open `http://localhost:3000` in your browser.

---

### Docker Compose Containerized Deployment

Deploy the entire production stack (FastAPI + Next.js) with isolated storage volumes in a single command.

#### 1. Setup Environment
Create a `.env` file in the root directory:
```env
GEMINI_API_KEY=your_google_gemini_api_key_here
```
*(If no API key is specified, the system automatically runs on a high-fidelity Clinical Mock engine for immediate verification).*

#### 2. Launch Stack
```bash
docker-compose up -d --build
```
- Frontend Access: `http://localhost:3000`
- FastAPI Gateway Swagger Docs: `http://localhost:8000/docs`
