import uuid
from sqlalchemy.orm import Session
from app.models.notification import UserNotification

class NotificationService:
    def create_notification(
        self,
        db: Session,
        *,
        user_id: uuid.UUID,
        message_en: str,
        message_bn: str,
        redirect_url: str | None = None
    ) -> UserNotification:
        """
        Creates a new UserNotification, saves it to the database, and returns it.
        """
        notification = UserNotification(
            user_id=user_id,
            message_en=message_en,
            message_bn=message_bn,
            redirect_url=redirect_url,
            is_read=False
        )
        db.add(notification)
        db.commit()
        db.refresh(notification)
        return notification

    def get_user_notifications(
        self,
        db: Session,
        *,
        user_id: uuid.UUID,
        unread_only: bool = False
    ) -> list[UserNotification]:
        """
        Retrieves user notifications sorted by creation date descending.
        """
        query = db.query(UserNotification).filter(UserNotification.user_id == user_id)
        if unread_only:
            query = query.filter(UserNotification.is_read == False)
        return query.order_by(UserNotification.created_at.desc()).all()

    def mark_all_as_read(
        self,
        db: Session,
        *,
        user_id: uuid.UUID
    ) -> int:
        """
        Marks all unread notifications of the user as read. Returns count of updated entries.
        """
        rows_updated = db.query(UserNotification).filter(
            UserNotification.user_id == user_id,
            UserNotification.is_read.is_(False)
        ).update({UserNotification.is_read: True}, synchronize_session=False)
        db.commit()
        return rows_updated

    def mark_as_read(
        self,
        db: Session,
        *,
        notification_id: uuid.UUID,
        user_id: uuid.UUID
    ) -> UserNotification | None:
        """
        Marks a specific notification as read.
        """
        notification = db.query(UserNotification).filter(
            UserNotification.id == notification_id,
            UserNotification.user_id == user_id
        ).first()
        if notification:
            notification.is_read = True
            db.add(notification)
            db.commit()
            db.refresh(notification)
        return notification

notification_service = NotificationService()
