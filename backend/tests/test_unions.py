from fastapi.testclient import TestClient
from fastapi import Depends
from sqlalchemy.orm import Session
from app.main import app
from app.models.user import User
from app.models.union import Union
from app.api.deps import get_db
import pytest

client = TestClient(app)


def register_and_login_helper(phone: str, union_id: str = None):
    payload = {
        "phone": phone,
        "password": "securepassword123",
        "full_name_en": f"Staff {phone[-4:]}",
        "full_name_bn": "স্টাফ মেম্বার",
        "nid": f"20000{phone[-5:]}",
        "date_of_birth": "1990-05-15",
        "ward_number": 1,
        "village": "Parishad Village"
    }
    if union_id:
        payload["union_id"] = union_id
    client.post("/api/v1/auth/register", json=payload)
    login_resp = client.post("/api/v1/auth/login", json={"phone": phone, "password": "securepassword123"})
    return {"Authorization": f"Bearer {login_resp.json()['access_token']}"}


@app.post("/api/v1/test-unions-promote/{phone}/{role}")
def mock_unions_promote(phone: str, role: str, db: Session = Depends(get_db)):
    user = db.query(User).filter(User.phone == phone).first()
    if user:
        user.role = role
        db.commit()
    return {"status": "promoted"}


@app.post("/api/v1/test-unions-create-union")
def mock_unions_create_union(name: str, db: Session = Depends(get_db)):
    union = Union(
        name_en=name,
        name_bn="অন্য ইউনিয়ন",
        upazila="Test Upazila",
        district="Test District"
    )
    db.add(union)
    db.commit()
    return {"id": str(union.id)}


def test_list_unions(setup_database):
    # Test new ID-free /unions/settings route works
    response = client.get("/api/v1/unions")
    assert response.status_code == 200
    unions = response.json()
    assert len(unions) > 0
    assert "id" in unions[0]
    assert "bkash_number" in unions[0]
    assert "payment_screenshot_required" in unions[0]


def test_union_settings_rbac_and_isolation(setup_database):
    # 1. Fetch a default registered union
    unions_resp = client.get("/api/v1/unions")
    union1_id = unions_resp.json()[0]["id"]

    # 2. Register users
    citizen_headers = register_and_login_helper("01600000001")
    admin_headers = register_and_login_helper("01600000002")
    client.post("/api/v1/test-unions-promote/01600000002/UnionAdmin")

    # 3. Create a second union for isolation tests
    other_union = client.post("/api/v1/test-unions-create-union?name=Comilla%20Sadar")
    union2_id = other_union.json()["id"]

    # --- GET SETTINGS ---
    # Citizen can fetch settings for their OWN union
    citizen_get_own = client.get(f"/api/v1/unions/{union1_id}/settings", headers=citizen_headers)
    assert citizen_get_own.status_code == 200

    # In single-union mode, check_union_isolation is a no-op
    citizen_get_other = client.get(f"/api/v1/unions/{union2_id}/settings", headers=citizen_headers)
    assert citizen_get_other.status_code == 200

    # Admin can fetch settings
    admin_get = client.get(f"/api/v1/unions/{union1_id}/settings", headers=admin_headers)
    assert admin_get.status_code == 200
    assert admin_get.json()["bkash_number"] == "01711223344"

    # --- UPDATE SETTINGS ---
    settings_payload = {
        "bkash_number": "01700000000",
        "nagad_number": "01800000000",
        "payment_instructions": "Send money to the union bKash/Nagad account and enter the TxID below.",
        "payment_screenshot_required": True
    }

    # Citizen CANNOT update settings
    citizen_update = client.patch(f"/api/v1/unions/{union1_id}/settings", json=settings_payload, headers=citizen_headers)
    assert citizen_update.status_code == 403

    # UnionAdmin can update settings (isolation no-op)
    admin_update_other = client.patch(f"/api/v1/unions/{union2_id}/settings", json=settings_payload, headers=admin_headers)
    assert admin_update_other.status_code == 200

    # UnionAdmin updates settings of union 1
    admin_update_own = client.patch(f"/api/v1/unions/{union1_id}/settings", json=settings_payload, headers=admin_headers)
    assert admin_update_own.status_code == 200

    data = admin_update_own.json()
    assert data["bkash_number"] == "01700000000"
    assert data["nagad_number"] == "01800000000"
    assert data["payment_instructions"] == "Send money to the union bKash/Nagad account and enter the TxID below."
    assert data["payment_screenshot_required"] is True

    # Check ID-free settings endpoint work
    id_free_get = client.get("/api/v1/unions/settings", headers=admin_headers)
    assert id_free_get.status_code == 200
    assert id_free_get.json()["bkash_number"] == "01700000000"

    id_free_patch = client.patch("/api/v1/unions/settings", json={"bkash_number": "01777777777"}, headers=admin_headers)
    assert id_free_patch.status_code == 200
    assert id_free_patch.json()["bkash_number"] == "01777777777"
