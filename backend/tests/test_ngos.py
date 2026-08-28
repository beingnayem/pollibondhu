import pytest
import uuid
from fastapi.testclient import TestClient
from app.main import app
from app.models.ngo import Ngo
from fastapi import Depends
from app.api.deps import get_db

client = TestClient(app)


def register_and_login_helper(phone: str, role: str = "Citizen"):
    payload = {
        "phone": phone,
        "password": "securepassword123",
        "full_name_en": f"User {phone[-4:]}",
        "full_name_bn": "ব্যবহারকারী",
        "nid": f"40000{phone[-5:]}",
        "date_of_birth": "1995-08-20",
        "ward_number": 2,
        "village": "Union Village"
    }
    client.post("/api/v1/auth/register", json=payload)
    login_resp = client.post("/api/v1/auth/login", json={"phone": phone, "password": "securepassword123"})
    
    # If not a standard Citizen, promote them
    if role != "Citizen":
        client.post(f"/api/v1/test-ngos-promote/{phone}/{role}")
        
    return {"Authorization": f"Bearer {login_resp.json()['access_token']}"}


# Promote route helper for testing
@app.post("/api/v1/test-ngos-promote/{phone}/{role}")
def mock_ngos_promote(phone: str, role: str, db = Depends(get_db)):
    from app.models.user import User
    from fastapi import Depends
    user = db.query(User).filter(User.phone == phone).first()
    if user:
        user.role = role
        db.commit()
    return {"status": "promoted"}


def test_ngo_crud_flow_and_rbac(setup_database):
    # 1. Register users
    citizen_headers = register_and_login_helper("01811111111", "Citizen")
    admin_headers = register_and_login_helper("01822222222", "UnionAdmin")

    # 2. Citizen tries to create an NGO -> Should be forbidden
    ngo_payload = {
        "name_en": "BRAC Education",
        "name_bn": "ব্র্যাক শিক্ষা",
        "category": "Education",
        "description_en": "Provides primary education support programs.",
        "description_bn": "প্রাথমিক শিক্ষা সহায়তা কর্মসূচি প্রদান করে।",
        "phone": "01711223344",
        "email": "brac@example.com",
        "website": "https://www.brac.net",
        "office_address_en": "Union Bazar, Ward 2",
        "office_address_bn": "ইউনিয়ন বাজার, ২ নং ওয়ার্ড",
        "contact_person_en": "Mr. Karim",
        "contact_person_bn": "জনাব করিম"
    }
    citizen_create = client.post("/api/v1/ngos", json=ngo_payload, headers=citizen_headers)
    assert citizen_create.status_code == 403

    # 3. Admin creates an NGO -> Should succeed
    admin_create = client.post("/api/v1/ngos", json=ngo_payload, headers=admin_headers)
    assert admin_create.status_code == 201
    ngo_data = admin_create.json()
    assert ngo_data["name_en"] == "BRAC Education"
    assert "id" in ngo_data
    ngo_id = ngo_data["id"]

    # Create a second NGO for testing search/filter
    ngo_payload_2 = {
        "name_en": "Grameen Health",
        "name_bn": "গ্রামীণ স্বাস্থ্য",
        "category": "Health",
        "description_en": "Community clinics and maternal health services.",
        "description_bn": "কমিউনিটি ক্লিনিক এবং মাতৃস্বাস্থ্য সেবা।",
        "phone": "01822334455",
        "office_address_en": "Sadar Road",
        "office_address_bn": "সদর রোড",
        "is_active": True
    }
    admin_create_2 = client.post("/api/v1/ngos", json=ngo_payload_2, headers=admin_headers)
    assert admin_create_2.status_code == 201

    # 4. Public lists and filters NGOs (No Auth required)
    list_all = client.get("/api/v1/ngos")
    assert list_all.status_code == 200
    assert len(list_all.json()) >= 2

    # Filter by category
    list_health = client.get("/api/v1/ngos?category=Health")
    assert list_health.status_code == 200
    assert len(list_health.json()) == 1
    assert list_health.json()[0]["name_en"] == "Grameen Health"

    # Search by keyword
    search_brac = client.get("/api/v1/ngos?q=education")
    assert search_brac.status_code == 200
    assert len(search_brac.json()) == 1
    assert search_brac.json()[0]["name_en"] == "BRAC Education"

    # 5. Retrieve single NGO
    get_single = client.get(f"/api/v1/ngos/{ngo_id}")
    assert get_single.status_code == 200
    assert get_single.json()["name_en"] == "BRAC Education"

    # 6. Admin updates NGO
    update_payload = {
        "name_en": "BRAC School Program",
        "category": "Education Services"
    }
    admin_update = client.patch(f"/api/v1/ngos/{ngo_id}", json=update_payload, headers=admin_headers)
    assert admin_update.status_code == 200
    assert admin_update.json()["name_en"] == "BRAC School Program"
    assert admin_update.json()["category"] == "Education Services"

    # Citizen tries to update -> Should be forbidden
    citizen_update = client.patch(f"/api/v1/ngos/{ngo_id}", json=update_payload, headers=citizen_headers)
    assert citizen_update.status_code == 403

    # 7. Admin deletes NGO
    admin_delete = client.delete(f"/api/v1/ngos/{ngo_id}", headers=admin_headers)
    assert admin_delete.status_code == 204

    # Verify deleted
    get_deleted = client.get(f"/api/v1/ngos/{ngo_id}")
    assert get_deleted.status_code == 404
