import uuid
from typing import Any
from fastapi import APIRouter, Depends, status, Query, Path, HTTPException
from sqlalchemy.orm import Session

from app.api import deps
from app.db.session import get_db
from app.models.user import User
from app.services.notification import notification_service
from app.schemas.notification import NotificationResponse

router = APIRouter()

@router.get("", response_model=list[NotificationResponse])
def get_notifications(
    unread_only: bool = Query(False, description="Filter for unread notifications only"),
    db: Session = Depends(get_db),
    current_user: User = Depends(deps.get_current_active_user)
) -> Any:
    """
    Retrieves all notifications for the active authenticated user.
    """
    return notification_service.get_user_notifications(
        db=db,
        user_id=current_user.id,
        unread_only=unread_only
    )

@router.post("/read-all", response_model=dict[str, Any])
def read_all_notifications(
    db: Session = Depends(get_db),
    current_user: User = Depends(deps.get_current_active_user)
) -> Any:
    """
    Marks all notifications for the active user as read.
    """
    count = notification_service.mark_all_as_read(db=db, user_id=current_user.id)
    return {"status": "success", "marked_read_count": count}

@router.patch("/{notification_id}/read", response_model=NotificationResponse)
def read_notification(
    notification_id: uuid.UUID = Path(...),
    db: Session = Depends(get_db),
    current_user: User = Depends(deps.get_current_active_user)
) -> Any:
    """
    Marks a specific notification as read.
    """
    notification = notification_service.mark_as_read(
        db=db,
        notification_id=notification_id,
        user_id=current_user.id
    )
    if not notification:
        raise HTTPException(
            status_code=status.HTTP_404_NOT_FOUND,
            detail="Notification not found or access denied."
        )
    return notification
