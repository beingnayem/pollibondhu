from __future__ import annotations

from dataclasses import dataclass
from typing import Protocol

from sqlalchemy.orm import Session

from app.models.complaint import Complaint
from app.models.user import User
from app.services.audit import record_audit
from app.services.notification import notification_service


@dataclass(frozen=True)
class ComplaintStatusChangedEvent:
    db: Session
    complaint: Complaint
    actor: User
    previous_status: str
    new_status: str
    notes: str | None = None


class ComplaintStatusObserver(Protocol):
    def update(self, event: ComplaintStatusChangedEvent) -> None:
        raise NotImplementedError


class ComplaintNotificationObserver:
    def update(self, event: ComplaintStatusChangedEvent) -> None:
        if not event.complaint.citizen_id:
            return

        status_bn_map = {
            "SUBMITTED": "দাখিলকৃত",
            "UNDER_REVIEW": "পর্যালোচনারধীন",
            "ASSIGNED": "নিয়োজিত",
            "IN_PROGRESS": "চলমান",
            "RESOLVED": "সমাধানকৃত",
            "CLOSED": "বন্ধ",
            "REJECTED": "বাতিলকৃত",
        }
        status_bn = status_bn_map.get(event.new_status, event.new_status)
        notification_service.create_notification(
            db=event.db,
            user_id=event.complaint.citizen_id,
            message_en=f"Your complaint status has been updated to '{event.new_status}'.",
            message_bn=f"আপনার অভিযোগের স্থিতি পরিবর্তন করে '{status_bn}' করা হয়েছে।",
            redirect_url=f"/my-portal?tab=complaints&complaint_id={event.complaint.id}",
        )


class ComplaintAuditObserver:
    def update(self, event: ComplaintStatusChangedEvent) -> None:
        record_audit(
            event.db,
            event.actor,
            "COMPLAINT_STATUS_CHANGED",
            "Complaint",
            event.complaint.id,
            {
                "old_status": event.previous_status,
                "new_status": event.new_status,
                "notes": event.notes,
            },
        )


class DomainEventPublisher:
    def __init__(self, observers: list[ComplaintStatusObserver] | None = None):
        self._observers = observers or []

    def subscribe(self, observer: ComplaintStatusObserver) -> None:
        self._observers.append(observer)

    def notify(self, event: ComplaintStatusChangedEvent) -> None:
        for observer in self._observers:
            observer.update(event)


complaint_status_changed_publisher = DomainEventPublisher(
    observers=[ComplaintNotificationObserver(), ComplaintAuditObserver()]
)
