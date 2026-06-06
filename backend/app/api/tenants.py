from fastapi import APIRouter, Depends, HTTPException
from sqlalchemy.orm import Session
from pydantic import BaseModel

from app.core.database import get_db
from app.services.auth_service import RoleChecker
from app.models.all_models import Tenant, User

router = APIRouter(dependencies=[Depends(RoleChecker(["super_admin"]))])

class TenantUpdate(BaseModel):
    name: str | None = None
    subscription: str | None = None # free, professional, enterprise
    status: str | None = None # active, suspended

@router.get("/")
def list_tenants(db: Session = Depends(get_db)):
    tenants = db.query(Tenant).all()
    res = []
    for t in tenants:
        user_count = db.query(User).filter(User.tenant_id == t.id).count()
        res.append({
            "id": t.id,
            "name": t.name,
            "domain": t.domain,
            "tenant_type": t.tenant_type,
            "subscription": t.subscription,
            "status": t.status,
            "created_at": t.created_at,
            "user_count": user_count
        })
    return res

@router.put("/{tenant_id}")
def update_tenant(tenant_id: int, update_data: TenantUpdate, db: Session = Depends(get_db)):
    tenant = db.query(Tenant).filter(Tenant.id == tenant_id).first()
    if not tenant:
        raise HTTPException(status_code=404, detail="Tenant not found")
        
    if update_data.name is not None:
        tenant.name = update_data.name
    if update_data.subscription is not None:
        tenant.subscription = update_data.subscription
    if update_data.status is not None:
        tenant.status = update_data.status
        
    db.commit()
    db.refresh(tenant)
    return {
        "id": tenant.id,
        "name": tenant.name,
        "domain": tenant.domain,
        "subscription": tenant.subscription,
        "status": tenant.status
    }

@router.delete("/{tenant_id}")
def delete_tenant(tenant_id: int, db: Session = Depends(get_db)):
    tenant = db.query(Tenant).filter(Tenant.id == tenant_id).first()
    if not tenant:
        raise HTTPException(status_code=404, detail="Tenant not found")
        
    db.delete(tenant)
    db.commit()
    return {"detail": f"Tenant {tenant_id} deleted successfully"}
