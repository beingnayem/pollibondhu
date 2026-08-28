import pytest
import uuid
from fastapi.testclient import TestClient
from fastapi import Depends
from app.main import app
from app.models.emergency_contact import EmergencyContact
from app.api.deps import get_db

client = TestClient(app)


def register_and_login_helper(phone: str, role: str = "Citizen"):
    payload = {
        "phone": phone,
        "password": "securepassword123",
        "full_name_en": f"User {phone[-4:]}",
        "full_name_bn": "ব্যবহারকারী",
        "nid": f"50000{phone[-5:]}",
        "date_of_birth": "1995-08-20",
        "ward_number": 2,
        "village": "Union Village"
    }
    client.post("/api/v1/auth/register", json=payload)
    login_resp = client.post("/api/v1/auth/login", json={"phone": phone, "password": "securepassword123"})
    
    # Promote if not Citizen
    if role != "Citizen":
        client.post(f"/api/v1/test-emergency-promote/{phone}/{role}")
        
    return {"Authorization": f"Bearer {login_resp.json()['access_token']}"}


# Promote route helper for testing
@app.post("/api/v1/test-emergency-promote/{phone}/{role}")
def mock_emergency_promote(phone: str, role: str, db = Depends(get_db)):
    from app.models.user import User
    user = db.query(User).filter(User.phone == phone).first()
    if user:
        user.role = role
        db.commit()
    return {"status": "promoted"}


def test_emergency_contact_crud_flow_and_rbac(setup_database):
    # 1. Register users
    citizen_headers = register_and_login_helper("01711111111", "Citizen")
    admin_headers = register_and_login_helper("01722222222", "UnionAdmin")

    # 2. Citizen tries to create a contact -> Should be forbidden
    contact_payload = {
        "name_en": "Upazila Fire Service",
        "name_bn": "উপজেলা ফায়ার সার্ভিস",
        "phone": "01711999888",
        "category": "Fire Service"
    }
    citizen_create = client.post("/api/v1/emergency-contacts", json=contact_payload, headers=citizen_headers)
    assert citizen_create.status_code == 403

    # 3. Admin creates a contact -> Should succeed
    admin_create = client.post("/api/v1/emergency-contacts", json=contact_payload, headers=admin_headers)
    assert admin_create.status_code == 201
    contact_data = admin_create.json()
    assert contact_data["name_en"] == "Upazila Fire Service"
    assert "id" in contact_data
    contact_id = contact_data["id"]

    # Create a second contact for testing search/filter
    contact_payload_2 = {
        "name_en": "District Hospital Ambulance",
        "name_bn": "জেলা হাসপাতাল অ্যাম্বুলেন্স",
        "phone": "999",
        "category": "Medical & Ambulance"
    }
    admin_create_2 = client.post("/api/v1/emergency-contacts", json=contact_payload_2, headers=admin_headers)
    assert admin_create_2.status_code == 201

    # 4. Public lists and filters emergency contacts (No Auth required)
    list_all = client.get("/api/v1/emergency-contacts")
    assert list_all.status_code == 200
    assert len(list_all.json()) >= 2

    # Filter by category
    list_medical = client.get("/api/v1/emergency-contacts", params={"category": "Medical & Ambulance"})
    assert list_medical.status_code == 200
    assert len(list_medical.json()) == 1
    assert list_medical.json()[0]["name_en"] == "District Hospital Ambulance"

    # Search by keyword
    search_fire = client.get("/api/v1/emergency-contacts?q=fire")
    assert search_fire.status_code == 200
    assert len(search_fire.json()) == 1
    assert search_fire.json()[0]["name_en"] == "Upazila Fire Service"

    # 5. Admin updates contact
    update_payload = {
        "name_en": "Upazila Fire Brigade",
        "phone": "16163"
    }
    admin_update = client.patch(f"/api/v1/emergency-contacts/{contact_id}", json=update_payload, headers=admin_headers)
    assert admin_update.status_code == 200
    assert admin_update.json()["name_en"] == "Upazila Fire Brigade"
    assert admin_update.json()["phone"] == "16163"

    # Citizen tries to update -> Should be forbidden
    citizen_update = client.patch(f"/api/v1/emergency-contacts/{contact_id}", json=update_payload, headers=citizen_headers)
    assert citizen_update.status_code == 403

    # 6. Admin deletes contact
    admin_delete = client.delete(f"/api/v1/emergency-contacts/{contact_id}", headers=admin_headers)
    assert admin_delete.status_code == 204
