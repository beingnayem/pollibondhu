from datetime import datetime

from fastapi import APIRouter, Depends, Query
from sqlalchemy.orm import Session

from app.api import deps
from app.core.exceptions import PermissionDeniedError
from app.core.permissions import Permission, Role
from app.db.session import get_db
from app.models.audit_log import AuditLog
from app.models.user import User
from app.schemas.audit import AuditLogResponse

router = APIRouter()


@router.get("", response_model=list[AuditLogResponse])
def list_audit_logs(
    search: str | None = Query(None, max_length=100),
    actor_id: str | None = Query(None),
    action: str | None = Query(None, max_length=100),
    entity: str | None = Query(None, max_length=100),
    date_from: datetime | None = Query(None),
    date_to: datetime | None = Query(None),
    limit: int = Query(100, ge=1, le=500),
    db: Session = Depends(get_db),
    current_user: User = Depends(deps.get_current_active_user),
) -> list[AuditLogResponse]:
    if current_user.role == Role.SUPER_ADMIN:
        allowed = True
    else:
        allowed = deps.check_permission(Permission.READ_UNION_AUDIT)(current_user)
    if not allowed:
        raise PermissionDeniedError(message="Audit log access required.")

    query = db.query(AuditLog).outerjoin(User, AuditLog.actor_id == User.id)
    if actor_id:
        query = query.filter(AuditLog.actor_id == actor_id)
    if action:
        query = query.filter(AuditLog.action == action)
    if entity:
        query = query.filter(AuditLog.entity == entity)
    if date_from:
        query = query.filter(AuditLog.occurred_at >= date_from)
    if date_to:
        query = query.filter(AuditLog.occurred_at <= date_to)
    if search:
        pattern = f"%{search}%"
        query = query.filter(
            (AuditLog.action.ilike(pattern))
            | (AuditLog.entity.ilike(pattern))
            | (AuditLog.entity_id.ilike(pattern))
            | (User.phone.ilike(pattern))
        )

    logs = query.order_by(AuditLog.occurred_at.desc()).limit(limit).all()
    return [AuditLogResponse(
        id=str(log.id),
        actor_id=str(log.actor_id) if log.actor_id else None,
        actor_name=log.actor.profile.full_name_en if log.actor and log.actor.profile else None,
        actor_phone=log.actor.phone if log.actor else None,
        action=log.action,
        entity=log.entity,
        entity_id=log.entity_id,
        occurred_at=log.occurred_at,
        metadata=log.metadata_json or {},
    ) for log in logs]