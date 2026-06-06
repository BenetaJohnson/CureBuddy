import logging
from fastapi import FastAPI, Request, status
from fastapi.responses import JSONResponse
from fastapi.middleware.cors import CORSMiddleware

from app.core.config import settings
from app.core.database import engine, Base
# Import all models to ensure they are registered with Base metadata
from app.models.all_models import Tenant, User, PatientProfile, DoctorProfile, Appointment, MedicalRecord, DocumentIndex, ConsultationSession

from app.api import auth, tenants, appointments, records, ai, rag, analytics

# Setup Logging
logging.basicConfig(level=logging.INFO)
logger = logging.getLogger("curebuddy.main")

# Initialize SQLite database schemas
try:
    Base.metadata.create_all(bind=engine)
    logger.info("Database tables successfully initialized.")
    
    # Seed Database with default accounts
    from app.core.database import SessionLocal
    from app.services.auth_service import AuthService
    
    db = SessionLocal()
    try:
        if db.query(User).count() == 0:
            logger.info("Seeding database with default test accounts...")
            # Create default tenants
            t1 = AuthService.create_tenant(db, "City Medical Center", "citymed.org", "hospital", "professional")
            t2 = AuthService.create_tenant(db, "St. Jude Medical College", "stjude.edu", "college", "enterprise")
            
            # Create default users
            AuthService.register_user(db, "super@curebuddy.com", "password123", "Dr. Amanda Ross", "super_admin", None)
            AuthService.register_user(db, "admin@citymed.org", "password123", "Arthur Dent", "org_admin", t1.id)
            AuthService.register_user(db, "doctor@citymed.org", "password123", "Dr. Sarah Jenkins", "doctor", t1.id)
            AuthService.register_user(db, "student@stjude.edu", "password123", "Emily Watson", "student", t2.id)
            AuthService.register_user(db, "patient@gmail.com", "password123", "John Miller", "patient", t1.id)
            logger.info("Database seeding completed successfully.")
    except Exception as seed_err:
        logger.error(f"Failed to seed database: {seed_err}")
    finally:
        db.close()
except Exception as e:
    logger.error(f"Database initialization failed: {e}")


app = FastAPI(
    title=settings.PROJECT_NAME,
    description="Backend API for CureBuddy - AI-Powered Healthcare Intelligence SaaS Platform",
    version="1.0.0",
    docs_url="/docs",
    redoc_url="/redoc"
)

# CORS Middleware Config
app.add_middleware(
    CORSMiddleware,
    allow_origins=["*"],  # Adjust for production
    allow_credentials=True,
    allow_methods=["*"],
    allow_headers=["*"],
)

# Global Exception Handler
@app.exception_handler(Exception)
async def global_exception_handler(request: Request, exc: Exception):
    logger.error(f"Unhandled exception occurred at {request.url.path}: {exc}", exc_info=True)
    return JSONResponse(
        status_code=status.HTTP_500_INTERNAL_SERVER_ERROR,
        content={"detail": "An internal server error occurred. Please contact system support."}
    )

# Basic Health Check
@app.get("/")
def health_check():
    return {
        "status": "healthy",
        "project": settings.PROJECT_NAME,
        "api_docs": "/docs"
    }

# Bind Routers
app.include_router(auth.router, prefix=f"{settings.API_V1_STR}/auth", tags=["Authentication"])
app.include_router(tenants.router, prefix=f"{settings.API_V1_STR}/tenants", tags=["Tenant Management"])
app.include_router(appointments.router, prefix=f"{settings.API_V1_STR}/appointments", tags=["Appointments & Telemedicine"])
app.include_router(records.router, prefix=f"{settings.API_V1_STR}/records", tags=["Medical Records"])
app.include_router(ai.router, prefix=f"{settings.API_V1_STR}/ai", tags=["AI Clinical & Patient Assistant"])
app.include_router(rag.router, prefix=f"{settings.API_V1_STR}/rag", tags=["Medical RAG Workspace"])
app.include_router(analytics.router, prefix=f"{settings.API_V1_STR}/analytics", tags=["Dashboard Analytics"])
