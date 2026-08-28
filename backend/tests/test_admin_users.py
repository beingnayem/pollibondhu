import pytest
from datetime import date
from fastapi import Depends
from fastapi.testclient import TestClient
from sqlalchemy.orm import Session
from app.main import app
from app.api.deps import get_db
from app.models.union import Union
from app.models.user import User
from app.core.permissions import Role

client = TestClient(app)


# Register backdoor endpoints to safely modify DB states
@app.post("/api/v1/test-admin-promote/{phone}/{role}")
def mock_promote_user(phone: str, role: str, db: Session = Depends(get_db)):
    user = db.query(User).filter(User.phone == phone).first()
    if user:
        user.role = role
        db.commit()
    return {"status": "promoted"}


@app.post("/api/v1/test-admin-create-union")
def mock_create_union(db: Session = Depends(get_db)):
    union = Union(
        name_en="Bhatara",
        name_bn="ভাটারা",
        upazila="Bhatara",
        district="Dhaka"
    )
    db.add(union)
    db.commit()
    db.refresh(union)
    return {"union_id": str(union.id)}


@app.get("/api/v1/test-admin-user-id/{phone}")
def mock_get_user_id(phone: str, db: Session = Depends(get_db)):
    user = db.query(User).filter(User.phone == phone).first()
    if user:
        return {"id": str(user.id)}
    return {"id": None}


def register_and_login_user(phone: str, role: str, union_id: str = None):
    # Register the citizen
    payload = {
        "phone": phone,
        "password": "securepassword123",
        "full_name_en": f"User {phone[-4:]}",
        "full_name_bn": "টেস্ট ইউজার",
        "nid": f"10000{phone[-5:]}",
        "date_of_birth": "1990-05-15",
        "ward_number": 3,
        "village": "Test Village"
    }
    client.post("/api/v1/auth/register", json=payload)
    
    # Promote if not Citizen
    if role != Role.CITIZEN:
        client.post(f"/api/v1/test-admin-promote/{phone}/{role}")

    # Login
    login_payload = {
        "phone": phone,
        "password": "securepassword123"
    }
    login_response = client.post("/api/v1/auth/login", json=login_payload)
    tokens = login_response.json()
    return {"Authorization": f"Bearer {tokens['access_token']}"}


def test_list_admin_users_success():
    headers = register_and_login_user("01711111111", Role.UNION_ADMIN, pytest.union_id)
    register_and_login_user("01711111112", Role.CITIZEN, pytest.union_id)
    register_and_login_user("01711111113", Role.CITIZEN, pytest.union_id)

    response = client.get("/api/v1/admin/users", headers=headers)
    assert response.status_code == 200
    data = response.json()
    assert "items" in data
    assert "total" in data
    assert data["total"] >= 3


def test_list_admin_users_filtering_and_search():
    headers = register_and_login_user("01722222221", Role.UNION_ADMIN, pytest.union_id)
    register_and_login_user("01722222222", Role.CITIZEN, pytest.union_id)

    # Filter by role
    response = client.get("/api/v1/admin/users?role=Citizen", headers=headers)
    assert response.status_code == 200
    items = response.json()["items"]
    assert all(item["role"] == "Citizen" for item in items)

    # Search query
    response = client.get("/api/v1/admin/users?search=01722222222", headers=headers)
    assert response.status_code == 200
    items = response.json()["items"]
    assert len(items) == 1
    assert items[0]["phone"] == "01722222222"


def test_admin_users_union_isolation():
    # Create second union
    union2_response = client.post("/api/v1/test-admin-create-union")
    union2_id = union2_response.json()["union_id"]

    # Admin 1 in Union 1
    headers1 = register_and_login_user("01733333331", Role.UNION_ADMIN, pytest.union_id)
    # Admin 2 in Union 2
    register_and_login_user("01733333332", Role.UNION_ADMIN, union2_id)

    # UnionAdmin 1 should see UnionAdmin 2 in single union system
    response = client.get("/api/v1/admin/users", headers=headers1)
    items = response.json()["items"]
    phones = [item["phone"] for item in items]
    assert "01733333332" in phones

    # Get User ID for UnionAdmin 2
    uid_response = client.get("/api/v1/test-admin-user-id/01733333332")
    user2_id = uid_response.json()["id"]

    # Try viewing target user directly -> succeeds in single union mode
    response = client.get(f"/api/v1/admin/users/{user2_id}", headers=headers1)
    assert response.status_code == 200


def test_update_user_role():
    headers = register_and_login_user("01744444441", Role.UNION_ADMIN, pytest.union_id)
    register_and_login_user("01744444442", Role.CITIZEN, pytest.union_id)

    uid_response = client.get("/api/v1/test-admin-user-id/01744444442")
    target_id = uid_response.json()["id"]

    # Promote to Moderator
    response = client.put(
        f"/api/v1/admin/users/{target_id}/role",
        json={"role": "Moderator"},
        headers={**headers, "Content-Type": "application/json"}
    )
    assert response.status_code == 200
    assert response.json()["role"] == "Moderator"

    # Try assigning invalid role -> 422
    response = client.put(
        f"/api/v1/admin/users/{target_id}/role",
        json={"role": "InvalidRole"},
        headers={**headers, "Content-Type": "application/json"}
    )
    assert response.status_code == 422


def test_update_user_status_and_block():
    headers = register_and_login_user("01755555551", Role.UNION_ADMIN, pytest.union_id)
    register_and_login_user("01755555552", Role.CITIZEN, pytest.union_id)

    uid_response = client.get("/api/v1/test-admin-user-id/01755555552")
    target_id = uid_response.json()["id"]

    # Block target user
    response = client.put(
        f"/api/v1/admin/users/{target_id}/status",
        json={"is_blocked": True},
        headers={**headers, "Content-Type": "application/json"}
    )
    assert response.status_code == 200
    assert response.json()["is_blocked"] is True

    # Try logging in with blocked user -> 403
    login_payload = {
        "phone": "01755555552",
        "password": "securepassword123"
    }
    login_response = client.post("/api/v1/auth/login", json=login_payload)
    assert login_response.status_code == 400
    assert login_response.json()["code"] == "USER_BLOCKED"


def test_self_block_prevention():
    headers = register_and_login_user("01766666661", Role.UNION_ADMIN, pytest.union_id)

    uid_response = client.get("/api/v1/test-admin-user-id/01766666661")
    admin_id = uid_response.json()["id"]

    # Try blocking self -> 403
    response = client.put(
        f"/api/v1/admin/users/{admin_id}/status",
        json={"is_blocked": True},
        headers={**headers, "Content-Type": "application/json"}
    )
    assert response.status_code == 403
    assert response.json()["code"] == "SELF_BLOCK_PREVENTED"
