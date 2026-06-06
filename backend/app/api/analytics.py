from fastapi import APIRouter, Depends, HTTPException
from sqlalchemy.orm import Session

from app.core.database import get_db
from app.services.auth_service import get_current_user, RoleChecker
from app.services.analytics_service import AnalyticsService
from app.models.all_models import User

router = APIRouter()

@router.get("/hospital")
def get_hospital_analytics(current_user: User = Depends(RoleChecker(["org_admin", "doctor", "super_admin"])), db: Session = Depends(get_db)):
    if not current_user.tenant_id:
        raise HTTPException(status_code=400, detail="Tenant context required")
    return AnalyticsService.get_hospital_metrics(db, current_user.tenant_id)

@router.get("/platform")
def get_platform_analytics(current_user: User = Depends(RoleChecker(["super_admin"])), db: Session = Depends(get_db)):
    return AnalyticsService.get_super_admin_metrics(db)
