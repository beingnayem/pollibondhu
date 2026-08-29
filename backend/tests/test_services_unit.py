import uuid
from unittest.mock import Mock

from app.services.audit import record_audit
from app.services.notification import NotificationService


def test_notification_creation_persists_a_new_unread_record():
    db = Mock()
    service = NotificationService()
    user_id = uuid.uuid4()

    notification = service.create_notification(
        db,
        user_id=user_id,
        message_en="Status updated",
        message_bn="অবস্থা হালনাগাদ করা হয়েছে",
        redirect_url="/my-portal",
    )

    assert notification.user_id == user_id
    assert notification.is_read is False
    assert notification.redirect_url == "/my-portal"
    db.add.assert_called_once_with(notification)
    db.commit.assert_called_once()
    db.refresh.assert_called_once_with(notification)


def test_mark_all_as_read_uses_one_scoped_update():
    db = Mock()
    query = db.query.return_value.filter.return_value
    query.update.return_value = 3

    updated = NotificationService().mark_all_as_read(db, user_id=uuid.uuid4())

    assert updated == 3
    query.update.assert_called_once()
    db.commit.assert_called_once()


def test_audit_record_is_added_without_committing_the_callers_transaction():
    db = Mock()
    actor = type("Actor", (), {"id": uuid.uuid4()})()

    record = record_audit(db, actor, "PAYMENT_VERIFIED", "Payment", "payment-1", {"amount": "50"})

    assert record.actor_id == actor.id
    assert record.entity_id == "payment-1"
    assert record.metadata_json == {"amount": "50"}
    db.add.assert_called_once_with(record)
    db.commit.assert_not_called()
