"""
MediCare Plus – Audit Service
Records every significant write action for security and compliance.
"""
from typing import Optional, Dict, Any
from sqlalchemy.orm import Session
from app.models.audit_log import AuditLog


def log_action(
    db: Session,
    action: str,
    entity: str,
    entity_id: Optional[int] = None,
    user_id: Optional[int] = None,
    details: Optional[Dict[str, Any]] = None,
    ip_address: Optional[str] = None,
) -> None:
    """
    Write an audit log entry.

    Usage (in a router after a commit):
        audit_service.log_action(db, "CREATE_APPOINTMENT", "appointment", appt.id, user.id, ip_address=request.client.host)
    """
    entry = AuditLog(
        user_id=user_id,
        action=action,
        entity=entity,
        entity_id=entity_id,
        details=details,
        ip_address=ip_address,
    )
    db.add(entry)
    db.commit()
