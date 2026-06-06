from sqlalchemy.orm import Session
from fastapi import HTTPException, status, Depends
from fastapi.security import OAuth2PasswordBearer
import jwt


from app.core.security import verify_password, get_password_hash, create_access_token, decode_token
from app.core.database import get_db
from app.models.all_models import User, Tenant, PatientProfile, DoctorProfile
from app.core.config import settings

oauth2_scheme = OAuth2PasswordBearer(tokenUrl=f"{settings.API_V1_STR}/auth/login")

class AuthService:
    @staticmethod
    def create_tenant(db: Session, name: str, domain: str, tenant_type: str, subscription: str = "free") -> Tenant:
        # Check if domain exists
        existing = db.query(Tenant).filter(Tenant.domain == domain).first()
        if existing:
            raise HTTPException(status_code=400, detail="Tenant domain already registered")
        
        tenant = Tenant(
            name=name,
            domain=domain,
            tenant_type=tenant_type,
            subscription=subscription,
            status="active"
        )
        db.add(tenant)
        db.commit()
        db.refresh(tenant)
        return tenant

    @staticmethod
    def register_user(db: Session, email: str, password: str, name: str, role: str, tenant_id: int | None = None) -> User:
        # Check if user email exists
        existing = db.query(User).filter(User.email == email).first()
        if existing:
            raise HTTPException(status_code=400, detail="Email already registered")
        
        # Verify tenant if role is not super_admin
        if role != "super_admin" and not tenant_id:
             raise HTTPException(status_code=400, detail="Tenant ID required for non-super admins")
        
        hashed = get_password_hash(password)
        user = User(
            email=email,
            password_hash=hashed,
            name=name,
            role=role,
            tenant_id=tenant_id,
            is_active=True
        )
        db.add(user)
        db.commit()
        db.refresh(user)

        # Initialize profiles
        if role == "patient":
            profile = PatientProfile(user_id=user.id)
            db.add(profile)
        elif role == "doctor":
            profile = DoctorProfile(
                user_id=user.id,
                specialty="General Medicine",
                license_number=f"LIC-{user.id}-MOCK",
                bio="Board certified healthcare practitioner.",
                availability={"slots": ["09:00", "10:00", "11:00", "14:00", "15:00", "16:00"]},
                consultation_fee=50.0
            )
            db.add(profile)
        
        db.commit()
        db.refresh(user)
        return user

    @staticmethod
    def authenticate_user(db: Session, email: str, password: str) -> dict[str, Any]:
        user = db.query(User).filter(User.email == email).first()
        if not user or not verify_password(password, user.password_hash):
            raise HTTPException(
                status_code=status.HTTP_401_UNAUTHORIZED,
                detail="Incorrect email or password",
                headers={"WWW-Authenticate": "Bearer"},
            )
        if not user.is_active:
            raise HTTPException(status_code=400, detail="Inactive user account")
            
        token = create_access_token(
            subject=user.email,
            role=user.role,
            tenant_id=user.tenant_id
        )
        
        tenant_name = user.tenant.name if user.tenant else "Platform Admin"
        
        return {
            "access_token": token,
            "token_type": "bearer",
            "user": {
                "id": user.id,
                "email": user.email,
                "name": user.name,
                "role": user.role,
                "tenant_id": user.tenant_id,
                "tenant_name": tenant_name
            }
        }

def get_current_user(token: str = Depends(oauth2_scheme), db: Session = Depends(get_db)) -> User:
    credentials_exception = HTTPException(
        status_code=status.HTTP_401_UNAUTHORIZED,
        detail="Could not validate credentials",
        headers={"WWW-Authenticate": "Bearer"},
    )
    payload = decode_token(token)
    if payload is None:
        raise credentials_exception
    
    email: str = payload.get("sub")
    if email is None:
        raise credentials_exception
        
    user = db.query(User).filter(User.email == email).first()
    if user is None:
        raise credentials_exception
    return user

class RoleChecker:
    def __init__(self, allowed_roles: list[str]):
        self.allowed_roles = allowed_roles

    def __call__(self, current_user: User = Depends(get_current_user)) -> User:
        if current_user.role not in self.allowed_roles:
            raise HTTPException(
                status_code=status.HTTP_403_FORBIDDEN,
                detail="Operational access forbidden for your role role"
            )
        return current_user
