import pytest
import uuid
from datetime import datetime, timedelta
from fastapi.testclient import TestClient
from fastapi import Depends
from app.main import app
from app.api.deps import get_db
from app.models.project import DevelopmentProject

client = TestClient(app)


def register_and_login_helper(phone: str, role: str = "Citizen"):
    payload = {
        "phone": phone,
        "password": "securepassword123",
        "full_name_en": f"User {phone[-4:]}",
        "full_name_bn": "ব্যবহারকারী",
        "nid": f"80000{phone[-5:]}",
        "date_of_birth": "1995-08-20",
        "ward_number": 2,
        "village": "Union Village"
    }
    client.post("/api/v1/auth/register", json=payload)
    login_resp = client.post("/api/v1/auth/login", json={"phone": phone, "password": "securepassword123"})
    
    # Promote if not Citizen
    if role != "Citizen":
        client.post(f"/api/v1/test-projects-promote/{phone}/{role}")
        
    return {"Authorization": f"Bearer {login_resp.json()['access_token']}"}


# Promote route helper for testing
@app.post("/api/v1/test-projects-promote/{phone}/{role}")
def mock_projects_promote(phone: str, role: str, db = Depends(get_db)):
    from app.models.user import User
    user = db.query(User).filter(User.phone == phone).first()
    if user:
        user.role = role
        db.commit()
    return {"status": "promoted"}


def test_project_crud_and_timeline_updates(setup_database):
    # 1. Register users
    citizen_headers = register_and_login_helper("01511111111", "Citizen")
    admin_headers = register_and_login_helper("01522222222", "UnionAdmin")

    # 2. Citizen tries to create a project -> Should fail (403)
    start_date = datetime.now().isoformat()
    end_date = (datetime.now() + timedelta(days=90)).isoformat()
    project_payload = {
        "title_en": "Bridge Reconstruction",
        "title_bn": "সেতু পুনর্নির্মাণ",
        "description_en": "Reconstructing the key connection bridge.",
        "description_bn": "সংযোগকারী প্রধান সেতু পুনর্নির্মাণ প্রকল্প।",
        "budget": 250000.0,
        "location_en": "Ward 4 River Crossing",
        "location_bn": "ওয়ার্ড ৪ নদী পারাপার",
        "start_date": start_date,
        "end_date": end_date,
        "status": "PLANNING",
        "progress": 0,
        "contractor_name_en": "Bengal Builders Ltd",
        "contractor_name_bn": "বেঙ্গল বিল্ডার্স লিমিটেড"
    }
    citizen_create = client.post("/api/v1/projects", json=project_payload, headers=citizen_headers)
    assert citizen_create.status_code == 403

    # 3. Admin creates the project -> Should succeed (201)
    admin_create = client.post("/api/v1/projects", json=project_payload, headers=admin_headers)
    assert admin_create.status_code == 201
    project_data = admin_create.json()
    assert project_data["title_en"] == "Bridge Reconstruction"
    assert "id" in project_data
    project_id = project_data["id"]

    # 4. Public lists projects
    list_projects_resp = client.get("/api/v1/projects")
    assert list_projects_resp.status_code == 200
    assert len(list_projects_resp.json()) == 1
    assert list_projects_resp.json()[0]["progress"] == 0

    # 5. Admin adds timeline milestone update -> Should succeed
    update_payload = {
        "update_title_en": "Foundation Piles Completed",
        "update_title_bn": "ভিত্তি পাইল সম্পন্ন",
        "update_description_en": "Completed concrete piling foundation.",
        "update_description_bn": "কংক্রিট পাইলিং ভিত্তিপ্রস্তর স্থাপন শেষ হয়েছে।",
        "progress": 25
    }
    timeline_resp = client.post(f"/api/v1/projects/{project_id}/updates", json=update_payload, headers=admin_headers)
    assert timeline_resp.status_code == 201
    timeline_data = timeline_resp.json()
    assert timeline_data["progress"] == 25
    assert "id" in timeline_data

    # 6. Verify project overall progress updated automatically to 25%
    list_projects_after_update = client.get("/api/v1/projects")
    assert list_projects_after_update.json()[0]["progress"] == 25

    # 7. Check invalid dates validation -> should fail
    invalid_dates_payload = project_payload.copy()
    invalid_dates_payload["start_date"] = (datetime.now() + timedelta(days=10)).isoformat()
    invalid_dates_payload["end_date"] = datetime.now().isoformat()
    invalid_dates_resp = client.post("/api/v1/projects", json=invalid_dates_payload, headers=admin_headers)
    assert invalid_dates_resp.status_code == 400
    assert invalid_dates_resp.json()["code"] == "INVALID_PROJECT_DATES"
