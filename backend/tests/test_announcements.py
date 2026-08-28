import pytest
from datetime import datetime, timedelta
from fastapi import Depends
from fastapi.testclient import TestClient
from sqlalchemy.orm import Session

from app.main import app
from app.models.user import User
from app.api.deps import get_db

client = TestClient(app)

def register_and_login_user(phone: str, ward_number: int = 3, role: str = "Citizen"):
    payload = {
        "phone": phone,
        "password": "securepassword123",
        "full_name_en": f"User {phone[-4:]}",
        "full_name_bn": "টেস্ট ইউজার",
        "nid": f"20000{phone[-5:]}",
        "date_of_birth": "1990-05-15",
        "ward_number": ward_number,
        "village": "Test Village"
    }
    client.post("/api/v1/auth/register", json=payload)
    login_payload = {
        "phone": phone,
        "password": "securepassword123"
    }
    login_response = client.post("/api/v1/auth/login", json=login_payload)
    tokens = login_response.json()
    return {"Authorization": f"Bearer {tokens['access_token']}"}

@app.post("/api/v1/test-announce-promote/{phone}/{role}")
def mock_announce_promote(phone: str, role: str, db: Session = Depends(get_db)):
    user = db.query(User).filter(User.phone == phone).first()
    if user:
        user.role = role
        db.commit()
    return {"status": "promoted"}

def test_announcements_full_lifecycle(setup_database):
    # 1. Setup actors
    headers_admin = register_and_login_user("01911111111", role="Citizen")
    client.post("/api/v1/test-announce-promote/01911111111/UnionAdmin")

    headers_citizen_w3 = register_and_login_user("01911111112", ward_number=3)
    headers_citizen_w2 = register_and_login_user("01911111113", ward_number=2)

    # 2. Admin creates multiple announcements:
    # A. Draft (should be hidden from citizens)
    draft_res = client.post("/api/v1/announcements", json={
        "title_en": "Draft News",
        "title_bn": "খসড়া খবর",
        "content_en": "Draft details...",
        "content_bn": "খসড়া বিবরণ...",
        "status": "Draft",
        "target_type": "All"
    }, headers=headers_admin)
    assert draft_res.status_code == 201

    # B. Published (visible to all)
    pub_res = client.post("/api/v1/announcements", json={
        "title_en": "General News",
        "title_bn": "সাধারণ খবর",
        "content_en": "General details...",
        "content_bn": "সাধারণ বিবরণ...",
        "status": "Published",
        "target_type": "All"
    }, headers=headers_admin)
    assert pub_res.status_code == 201
    pub_id = pub_res.json()["id"]

    # C. Scheduled in future (hidden from citizens)
    future_time = (datetime.now() + timedelta(days=2)).isoformat()
    sched_future_res = client.post("/api/v1/announcements", json={
        "title_en": "Scheduled Future News",
        "title_bn": "ভবিষ্যত নির্ধারিত খবর",
        "content_en": "Scheduled future details...",
        "content_bn": "ভবিষ্যত নির্ধারিত বিবরণ...",
        "status": "Scheduled",
        "target_type": "All",
        "scheduled_at": future_time
    }, headers=headers_admin)
    assert sched_future_res.status_code == 201

    # D. Expired in past (hidden from citizens)
    past_expiry = (datetime.now() - timedelta(days=1)).isoformat()
    # Note: to satisfy the Pydantic validator, reference publication must be in the past
    past_scheduled = (datetime.now() - timedelta(days=2)).isoformat()
    expired_res = client.post("/api/v1/announcements", json={
        "title_en": "Expired News",
        "title_bn": "মেয়াদোত্তীর্ণ খবর",
        "content_en": "Expired details...",
        "content_bn": "মেয়াদোত্তীর্ণ বিবরণ...",
        "status": "Scheduled",
        "target_type": "All",
        "scheduled_at": past_scheduled,
        "expires_at": past_expiry
    }, headers=headers_admin)
    assert expired_res.status_code == 201

    # E. Ward 3 target announcement
    w3_res = client.post("/api/v1/announcements", json={
        "title_en": "Ward 3 Only Alert",
        "title_bn": "ওয়ার্ড ৩ এর জন্য সতর্কবার্তা",
        "content_en": "Only for Ward 3 citizens...",
        "content_bn": "শুধুমাত্র ওয়ার্ড ৩ এর নাগরিকদের জন্য...",
        "status": "Published",
        "target_type": "Ward",
        "target_value": "3"
    }, headers=headers_admin)
    assert w3_res.status_code == 201

    # F. Group target announcement (Citizens only)
    group_res = client.post("/api/v1/announcements", json={
        "title_en": "Citizen Special Info",
        "title_bn": "নাগরিক বিশেষ তথ্য",
        "content_en": "Only for role Citizen...",
        "content_bn": "শুধুমাত্র সাধারণ নাগরিকদের জন্য...",
        "status": "Published",
        "target_type": "Group",
        "target_value": "Citizen"
    }, headers=headers_admin)
    assert group_res.status_code == 201

    # 3. Test visibility constraints
    # Public active announcements (unauthenticated)
    pub_active_res = client.get("/api/v1/announcements/active")
    assert pub_active_res.status_code == 200
    pub_active = pub_active_res.json()
    # Only B (General News) is visible (Draft, Future Scheduled, Expired, Ward-specific, and Group-specific should be filtered out)
    assert len(pub_active) == 1
    assert pub_active[0]["title_en"] == "General News"

    # Authenticated Citizen 1 (Ward 3)
    c1_active_res = client.get("/api/v1/announcements/active", headers=headers_citizen_w3)
    assert c1_active_res.status_code == 200
    c1_active = c1_active_res.json()
    # Should see B (General News), E (Ward 3 Only Alert), and F (Citizen Special Info)
    titles = [a["title_en"] for a in c1_active]
    assert "General News" in titles
    assert "Ward 3 Only Alert" in titles
    assert "Citizen Special Info" in titles
    assert "Draft News" not in titles
    assert "Scheduled Future News" not in titles
    assert "Expired News" not in titles

    # Authenticated Citizen 2 (Ward 2)
    c2_active_res = client.get("/api/v1/announcements/active", headers=headers_citizen_w2)
    c2_active = c2_active_res.json()
    c2_titles = [a["title_en"] for a in c2_active]
    # Should see B (General News) and F (Citizen Special Info), but NOT E (Ward 3 Only Alert)
    assert "General News" in c2_titles
    assert "Citizen Special Info" in c2_titles
    assert "Ward 3 Only Alert" not in c2_titles

    # Authenticated Admin (Group targeting checks)
    admin_active_res = client.get("/api/v1/announcements/active", headers=headers_admin)
    admin_active = admin_active_res.json()
    admin_titles = [a["title_en"] for a in admin_active]
    # Admins should see B (General News), but NOT F (Citizen Special Info, since their role is UnionAdmin)
    assert "General News" in admin_titles
    assert "Citizen Special Info" not in admin_titles

    # 4. Admin Admin-CRUD capabilities
    # Admin lists all announcements
    all_res = client.get("/api/v1/announcements", headers=headers_admin)
    assert all_res.status_code == 200
    assert len(all_res.json()) == 6

    # Admin updates B
    update_res = client.put(f"/api/v1/announcements/{pub_id}", json={
        "title_en": "Updated General News",
        "title_bn": "হালনাগাদকৃত সাধারণ খবর",
        "content_en": "Updated general details...",
        "content_bn": "হালনাগাদকৃত সাধারণ বিবরণ...",
        "status": "Published",
        "target_type": "All"
    }, headers=headers_admin)
    assert update_res.status_code == 200
    assert update_res.json()["title_en"] == "Updated General News"

    # Admin deletes B
    delete_res = client.delete(f"/api/v1/announcements/{pub_id}", headers=headers_admin)
    assert delete_res.status_code == 204

    # Confirm B is deleted
    all_res_after = client.get("/api/v1/announcements", headers=headers_admin)
    assert len(all_res_after.json()) == 5

    # 5. Citizen RBAC Enforcement
    # Citizen attempts to create announcement -> fails 403
    citizen_create_res = client.post("/api/v1/announcements", json={
        "title_en": "Hacker News",
        "title_bn": "হ্যাকার খবর",
        "content_en": "Hack details...",
        "content_bn": "হ্যাকার বিবরণ...",
        "status": "Published",
        "target_type": "All"
    }, headers=headers_citizen_w3)
    assert citizen_create_res.status_code == 403

    # Citizen attempts to list all announcements -> fails 403
    citizen_list_res = client.get("/api/v1/announcements", headers=headers_citizen_w3)
    assert citizen_list_res.status_code == 403
