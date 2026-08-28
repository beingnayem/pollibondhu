import uuid
from typing import Any
from fastapi import APIRouter, Depends, Query, status, Response
from sqlalchemy.orm import Session
from sqlalchemy import or_, and_, func

from app.api import deps
from app.db.session import get_db
from app.models.user import User
from app.models.announcement import Announcement
from app.core.permissions import Role, Permission, ROLE_PERMISSIONS
from app.core.exceptions import PermissionDeniedError
from app.core.errors import ObjectNotFoundError
from app.schemas.announcement import AnnouncementCreate, AnnouncementUpdate, AnnouncementResponse
from app.services.audit import record_audit

router = APIRouter()

def enforce_manage_announcements(user: User) -> None:
    """
    Helper to enforce administrative access for announcement management.
    Checks central ROLE_PERMISSIONS matrix.
    """
    user_perms = ROLE_PERMISSIONS.get(user.role, set())
    if Permission.MANAGE_ANNOUNCEMENTS not in user_perms:
        raise PermissionDeniedError(message="You do not have permission to manage announcements.")

def create_announcement_notifications(db: Session, announcement: Announcement) -> None:
    if announcement.status == "Published":
        from app.services.notification import notification_service
        from app.models.profile import Profile
        
        target_users_query = db.query(User)
        if announcement.target_type == "Ward" and announcement.target_value:
            try:
                ward_num = int(announcement.target_value)
                target_users_query = target_users_query.join(Profile).filter(Profile.ward_number == ward_num)
            except ValueError:
                pass
        elif announcement.target_type == "Group" and announcement.target_value:
            target_users_query = target_users_query.filter(User.role == announcement.target_value)
        
        target_users = target_users_query.all()
        for u in target_users:
            notification_service.create_notification(
                db=db,
                user_id=u.id,
                message_en=f"New Announcement: {announcement.title_en}",
                message_bn=f"নতুন ঘোষণা: {announcement.title_bn}",
                redirect_url="/my-portal"
            )

@router.post("", response_model=AnnouncementResponse, status_code=status.HTTP_201_CREATED)
def create_announcement(
    payload: AnnouncementCreate,
    db: Session = Depends(get_db),
    current_user: User = Depends(deps.get_current_active_user)
) -> Any:
    """
    Create a new announcement (Draft, Published, or Scheduled).
    Restricted to users with manage_announcements permission.
    """
    enforce_manage_announcements(current_user)

    announcement = Announcement(
        title_en=payload.title_en,
        title_bn=payload.title_bn,
        content_en=payload.content_en,
        content_bn=payload.content_bn,
        status=payload.status,
        target_type=payload.target_type,
        target_value=payload.target_value,
        scheduled_at=payload.scheduled_at,
        expires_at=payload.expires_at,
        author_id=current_user.id
    )
    db.add(announcement)
    record_audit(db, current_user, "ANNOUNCEMENT_PUBLISHED" if announcement.status == "Published" else "ANNOUNCEMENT_CREATED", "Announcement", announcement.id, {"status": announcement.status, "title_en": announcement.title_en, "target_type": announcement.target_type})
    db.commit()
    db.refresh(announcement)
    create_announcement_notifications(db, announcement)
    return announcement

@router.get("", response_model=list[AnnouncementResponse])
def list_announcements(
    db: Session = Depends(get_db),
    current_user: User = Depends(deps.get_current_active_user)
) -> Any:
    """
    List all announcements (including draft, scheduled, expired).
    Restricted to administrative users.
    """
    enforce_manage_announcements(current_user)
    return db.query(Announcement).order_by(Announcement.created_at.desc()).all()

@router.get("/active", response_model=list[AnnouncementResponse])
def list_active_announcements(
    db: Session = Depends(get_db),
    current_user: User | None = Depends(deps.get_current_user_optional)
) -> Any:
    """
    Publicly list active announcements.
    Filters by publication time, expiration time, and targets matches (Ward, Group, or All).
    """
    db_now = func.now()
    
    # Base visibility filters:
    # 1. Status is Published or Scheduled.
    # 2. If Scheduled, release time has passed.
    # 3. If Expiry is set, expiry time has not passed.
    visibility_filter = and_(
        Announcement.status.in_(["Published", "Scheduled"]),
        or_(Announcement.scheduled_at.is_(None), Announcement.scheduled_at <= db_now),
        or_(Announcement.expires_at.is_(None), Announcement.expires_at > db_now)
    )

    if not current_user:
        # Unauthenticated users only see announcements targeted to "All"
        return db.query(Announcement).filter(
            visibility_filter,
            Announcement.target_type == "All"
        ).order_by(Announcement.created_at.desc()).all()

    # Authenticated users get target filtering:
    # 1. Target type is "All"
    # 2. Target type is "Ward" and matches citizen's ward number
    # 3. Target type is "Group" and matches citizen's role
    targeting_conditions = [Announcement.target_type == "All"]
    
    if current_user.profile:
        targeting_conditions.append(
            and_(
                Announcement.target_type == "Ward",
                Announcement.target_value == str(current_user.profile.ward_number)
            )
        )
    
    targeting_conditions.append(
        and_(
            Announcement.target_type == "Group",
            Announcement.target_value == current_user.role
        )
    )

    return db.query(Announcement).filter(
        visibility_filter,
        or_(*targeting_conditions)
    ).order_by(Announcement.created_at.desc()).all()

@router.get("/{id}", response_model=AnnouncementResponse)
def get_announcement(
    id: uuid.UUID,
    db: Session = Depends(get_db),
    current_user: User = Depends(deps.get_current_active_user)
) -> Any:
    """
    Retrieve details of a single announcement.
    """
    announcement = db.query(Announcement).filter(Announcement.id == id).first()
    if not announcement:
        raise ObjectNotFoundError(message="Announcement not found.")
    return announcement

@router.put("/{id}", response_model=AnnouncementResponse)
def update_announcement(
    id: uuid.UUID,
    payload: AnnouncementUpdate,
    db: Session = Depends(get_db),
    current_user: User = Depends(deps.get_current_active_user)
) -> Any:
    """
    Update an announcement's content, status, targeting, or schedule.
    Restricted to users with manage_announcements permission.
    """
    enforce_manage_announcements(current_user)

    announcement = db.query(Announcement).filter(Announcement.id == id).first()
    if not announcement:
        raise ObjectNotFoundError(message="Announcement not found.")

    previous_status = announcement.status
    announcement.title_en = payload.title_en
    announcement.title_bn = payload.title_bn
    announcement.content_en = payload.content_en
    announcement.content_bn = payload.content_bn
    announcement.status = payload.status
    announcement.target_type = payload.target_type
    announcement.target_value = payload.target_value
    announcement.scheduled_at = payload.scheduled_at
    announcement.expires_at = payload.expires_at

    record_audit(db, current_user, "ANNOUNCEMENT_PUBLISHED" if payload.status == "Published" and previous_status != "Published" else "ANNOUNCEMENT_UPDATED", "Announcement", announcement.id, {"previous_status": previous_status, "status": payload.status, "title_en": payload.title_en})
    db.commit()
    db.refresh(announcement)
    create_announcement_notifications(db, announcement)
    return announcement

@router.delete("/{id}")
def delete_announcement(
    id: uuid.UUID,
    db: Session = Depends(get_db),
    current_user: User = Depends(deps.get_current_active_user)
) -> Response:
    """
    Delete an announcement.
    Restricted to users with manage_announcements permission.
    """
    enforce_manage_announcements(current_user)

    announcement = db.query(Announcement).filter(Announcement.id == id).first()
    if not announcement:
        raise ObjectNotFoundError(message="Announcement not found.")

    db.delete(announcement)
    db.commit()
    return Response(status_code=status.HTTP_204_NO_CONTENT)
