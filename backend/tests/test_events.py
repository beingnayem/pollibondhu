import pytest
import uuid
from datetime import datetime, timedelta
from fastapi.testclient import TestClient
from fastapi import Depends
from app.main import app
from app.api.deps import get_db
from app.models.event import Event, EventRegistration
from app.models.notification import UserNotification

client = TestClient(app)


def register_and_login_helper(phone: str, role: str = "Citizen"):
    payload = {
        "phone": phone,
        "password": "securepassword123",
        "full_name_en": f"User {phone[-4:]}",
        "full_name_bn": "ব্যবহারকারী",
        "nid": f"60000{phone[-5:]}",
        "date_of_birth": "1995-08-20",
        "ward_number": 2,
        "village": "Union Village"
    }
    client.post("/api/v1/auth/register", json=payload)
    login_resp = client.post("/api/v1/auth/login", json={"phone": phone, "password": "securepassword123"})
    
    # Promote if not Citizen
    if role != "Citizen":
        client.post(f"/api/v1/test-events-promote/{phone}/{role}")
        
    return {"Authorization": f"Bearer {login_resp.json()['access_token']}"}


# Promote route helper for testing
@app.post("/api/v1/test-events-promote/{phone}/{role}")
def mock_events_promote(phone: str, role: str, db = Depends(get_db)):
    from app.models.user import User
    user = db.query(User).filter(User.phone == phone).first()
    if user:
        user.role = role
        db.commit()
    return {"status": "promoted"}


def test_event_lifecycle_registration_and_reminders(setup_database):
    # 1. Register users
    citizen_headers = register_and_login_helper("01911111111", "Citizen")
    admin_headers = register_and_login_helper("01922222222", "UnionAdmin")

    # 2. Citizen tries to create an event -> Should be forbidden
    future_date = (datetime.now() + timedelta(days=2)).isoformat()
    event_payload = {
        "title_en": "Annual Town Hall",
        "title_bn": "বার্ষিক টাউন হল সভা",
        "description_en": "Discussing village road construction budget.",
        "description_bn": "গ্রামের রাস্তা নির্মাণ বাজেট আলোচনা।",
        "event_date": future_date,
        "location_en": "Parishad Auditorium",
        "location_bn": "পরিষদ অডিটোরিয়াম",
        "max_participants": 2,
        "is_active": True
    }
    citizen_create = client.post("/api/v1/events", json=event_payload, headers=citizen_headers)
    assert citizen_create.status_code == 403

    # 3. Admin creates the event -> Should succeed
    admin_create = client.post("/api/v1/events", json=event_payload, headers=admin_headers)
    assert admin_create.status_code == 201
    event_data = admin_create.json()
    assert event_data["title_en"] == "Annual Town Hall"
    assert "id" in event_data
    event_id = event_data["id"]

    # 4. Public lists events
    list_events_resp = client.get("/api/v1/events")
    assert list_events_resp.status_code == 200
    assert len(list_events_resp.json()) == 1
    assert list_events_resp.json()[0]["is_registered_by_me"] is False
    assert list_events_resp.json()[0]["registration_count"] == 0

    # 5. Citizen registers for the event -> Should succeed
    reg_resp = client.post(f"/api/v1/events/{event_id}/register", headers=citizen_headers)
    assert reg_resp.status_code == 201
    
    # Verify database reminder notification was triggered
    notifications_resp = client.get("/api/v1/notifications", headers=citizen_headers)
    assert notifications_resp.status_code == 200
    user_notifications = notifications_resp.json()
    assert len(user_notifications) >= 1
    # Check that notification text contains the event name
    assert "Event registration confirmed" in user_notifications[0]["message_en"]

    # 6. Check double registration -> Should fail
    double_reg = client.post(f"/api/v1/events/{event_id}/register", headers=citizen_headers)
    assert double_reg.status_code == 400
    assert double_reg.json()["code"] == "ALREADY_REGISTERED"

    # 7. Check capacity limits
    # Register admin as the second user (capacity max_participants = 2)
    reg_admin_resp = client.post(f"/api/v1/events/{event_id}/register", headers=admin_headers)
    assert reg_admin_resp.status_code == 201

    # Try to register a third user (exceed capacity)
    citizen_headers_3 = register_and_login_helper("01933333333", "Citizen")
    over_capacity_resp = client.post(f"/api/v1/events/{event_id}/register", headers=citizen_headers_3)
    assert over_capacity_resp.status_code == 400
    assert over_capacity_resp.json()["code"] == "CAPACITY_LIMIT_REACHED"

    # 8. List registrations as admin -> Should succeed
    regs_list_resp = client.get(f"/api/v1/events/{event_id}/registrations", headers=admin_headers)
    assert regs_list_resp.status_code == 200
    assert len(regs_list_resp.json()) == 2

    # List registrations as citizen -> Should fail
    regs_list_citizen_resp = client.get(f"/api/v1/events/{event_id}/registrations", headers=citizen_headers)
    assert regs_list_citizen_resp.status_code == 403

    # 9. Cancel registration
    cancel_resp = client.delete(f"/api/v1/events/{event_id}/register", headers=citizen_headers)
    assert cancel_resp.status_code == 204

    # Verify registration count is now 1
    list_events_after_cancel = client.get("/api/v1/events")
    assert list_events_after_cancel.json()[0]["registration_count"] == 1
