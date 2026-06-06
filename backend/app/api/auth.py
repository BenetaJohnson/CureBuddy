from fastapi import APIRouter, Depends, HTTPException, status
from fastapi.security import OAuth2PasswordRequestForm
from sqlalchemy.orm import Session
from pydantic import BaseModel, EmailStr

from app.core.database import get_db
from app.services.auth_service import AuthService, get_current_user
from app.models.all_models import User

router = APIRouter()

# Pydantic Schemas
class TenantRegister(BaseModel):
    name: str
    domain: str
    tenant_type: str
    subscription: str = "free"

class UserRegister(BaseModel):
    email: EmailStr
    password: str
    name: str
    role: str
    tenant_id: int | None = None

class LoginRequest(BaseModel):
    email: EmailStr
    password: str

@router.post("/register-tenant", status_code=status.HTTP_201_CREATED)
def register_tenant(tenant: TenantRegister, db: Session = Depends(get_db)):
    db_tenant = AuthService.create_tenant(
        db=db,
        name=tenant.name,
        domain=tenant.domain,
        tenant_type=tenant.tenant_type,
        subscription=tenant.subscription
    )
    return {
        "id": db_tenant.id,
        "name": db_tenant.name,
        "domain": db_tenant.domain,
        "tenant_type": db_tenant.tenant_type,
        "subscription": db_tenant.subscription
    }

@router.post("/register-user", status_code=status.HTTP_201_CREATED)
def register_user(user: UserRegister, db: Session = Depends(get_db)):
    db_user = AuthService.register_user(
        db=db,
        email=user.email,
        password=user.password,
        name=user.name,
        role=user.role,
        tenant_id=user.tenant_id
    )
    return {
        "id": db_user.id,
        "email": db_user.email,
        "name": db_user.name,
        "role": db_user.role,
        "tenant_id": db_user.tenant_id
    }

@router.post("/login")
def login(login_data: LoginRequest, db: Session = Depends(get_db)):
    # Standard JSON body login for easy fetch client integration
    return AuthService.authenticate_user(db, login_data.email, login_data.password)

@router.post("/token")
def login_oauth2(form_data: OAuth2PasswordRequestForm = Depends(), db: Session = Depends(get_db)):
    # OAuth2 standard token endpoint using form-data (required by OpenAPI interactive Swagger docs)
    return AuthService.authenticate_user(db, form_data.username, form_data.password)

@router.get("/me")
def read_users_me(current_user: User = Depends(get_current_user)):
    tenant_name = current_user.tenant.name if current_user.tenant else "Platform Admin"
    return {
        "id": current_user.id,
        "email": current_user.email,
        "name": current_user.name,
        "role": current_user.role,
        "tenant_id": current_user.tenant_id,
        "tenant_name": tenant_name,
        "is_active": current_user.is_active
    }
