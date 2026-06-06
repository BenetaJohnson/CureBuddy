from sqlalchemy.orm import Session
from sqlalchemy import func
from app.models.all_models import User, Tenant, Appointment, DoctorProfile, MedicalRecord, DocumentIndex

class AnalyticsService:
    @staticmethod
    def get_hospital_metrics(db: Session, tenant_id: int) -> dict:
        """Aggregate operational stats for a specific tenant admin dashboard."""
        total_appointments = db.query(Appointment).filter(Appointment.tenant_id == tenant_id).count()
        scheduled_appointments = db.query(Appointment).filter(Appointment.tenant_id == tenant_id, Appointment.status == "scheduled").count()
        completed_appointments = db.query(Appointment).filter(Appointment.tenant_id == tenant_id, Appointment.status == "completed").count()
        cancelled_appointments = db.query(Appointment).filter(Appointment.tenant_id == tenant_id, Appointment.status == "cancelled").count()
        
        active_doctors = db.query(User).filter(User.tenant_id == tenant_id, User.role == "doctor", User.is_active == True).count()
        active_patients = db.query(User).filter(User.tenant_id == tenant_id, User.role == "patient", User.is_active == True).count()
        
        # Calculate revenue from completed appointments
        completed_fees = db.query(func.sum(DoctorProfile.consultation_fee)).\
            join(User, User.id == DoctorProfile.user_id).\
            join(Appointment, Appointment.doctor_id == User.id).\
            filter(Appointment.tenant_id == tenant_id, Appointment.status == "completed").scalar()
            
        revenue = float(completed_fees) if completed_fees else 0.0

        # Document and Knowledge base stats
        total_docs = db.query(DocumentIndex).filter(DocumentIndex.tenant_id == tenant_id).count()
        total_records = db.query(MedicalRecord).filter(MedicalRecord.tenant_id == tenant_id).count()

        # Mock telemedicine call breakdown
        telemedicine_stats = {
            "total_sessions": completed_appointments,
            "video_minutes": completed_appointments * 15,
            "chat_messages": completed_appointments * 24
        }

        return {
            "appointments": {
                "total": total_appointments,
                "scheduled": scheduled_appointments,
                "completed": completed_appointments,
                "cancelled": cancelled_appointments
            },
            "staff": {
                "active_doctors": active_doctors,
                "active_patients": active_patients
            },
            "revenue": {
                "total": revenue,
                "pending": scheduled_appointments * 50.0 # Estimate potential revenue
            },
            "knowledge_base": {
                "uploaded_guidelines": total_docs,
                "patient_medical_records": total_records
            },
            "telemedicine": telemedicine_stats
        }

    @staticmethod
    def get_super_admin_metrics(db: Session) -> dict:
        """Aggregate platform-wide multi-tenant analytics for Super Admin."""
        total_users = db.query(User).count()
        total_tenants = db.query(Tenant).count()
        active_tenants = db.query(Tenant).filter(Tenant.status == "active").count()
        
        # Breakdown of tenants by type
        tenant_types = db.query(Tenant.tenant_type, func.count(Tenant.id)).group_by(Tenant.tenant_type).all()
        tenant_type_breakdown = {t_type: count for t_type, count in tenant_types}

        # Breakdown of subscriptions
        subscriptions = db.query(Tenant.subscription, func.count(Tenant.id)).filter(Tenant.status == "active").group_by(Tenant.subscription).all()
        sub_counts = {sub: count for sub, count in subscriptions}
        
        # Calculate Mock MRR and ARR
        # Free: $0, Professional: $150/mo, Enterprise: $800/mo
        pro_count = sub_counts.get("professional", 0)
        ent_count = sub_counts.get("enterprise", 0)
        mrr = (pro_count * 150.0) + (ent_count * 800.0)
        arr = mrr * 12

        # Mock AI queries and token cost calculations
        total_ai_queries = db.query(Appointment).count() * 12 + db.query(DocumentIndex).count() * 4 + 150 # Simulated baseline queries
        token_count = total_ai_queries * 1250 # average tokens per query
        ai_cost = (token_count / 1000000) * 0.075 # gemini 1.5 flash input/output rate estimation ($0.075 per 1M tokens)

        # Tenant-specific cost list
        tenants = db.query(Tenant).all()
        tenant_costs = []
        for t in tenants:
            t_user_count = db.query(User).filter(User.tenant_id == t.id).count()
            t_doc_count = db.query(DocumentIndex).filter(DocumentIndex.tenant_id == t.id).count()
            t_queries = t_user_count * 8 + t_doc_count * 3
            t_tokens = t_queries * 1100
            t_cost = (t_tokens / 1000000) * 0.075
            tenant_costs.append({
                "tenant_id": t.id,
                "tenant_name": t.name,
                "subscription": t.subscription,
                "queries": t_queries,
                "cost": round(t_cost, 4)
            })

        return {
            "platform": {
                "total_users": total_users,
                "total_tenants": total_tenants,
                "active_tenants": active_tenants
            },
            "subscription_breakdown": sub_counts,
            "tenant_type_breakdown": tenant_type_breakdown,
            "financials": {
                "mrr": mrr,
                "arr": arr
            },
            "ai_cost_analytics": {
                "total_queries": total_ai_queries,
                "estimated_tokens": token_count,
                "total_cost_usd": round(ai_cost, 4),
                "tenant_breakdown": tenant_costs
            }
        }
