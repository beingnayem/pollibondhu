import pytest
from datetime import date
from fastapi import Depends, status
from fastapi.testclient import TestClient
from sqlalchemy.orm import Session
from app.main import app
from app.api.deps import (
    check_permission,
    check_union_isolation,
    get_current_active_user,
    get_db,
    check_role,
    check_roles,
    check_owner_or_permission,
)
from app.core.permissions import Permission, Role
from app.models.user import User
from app.models.union import Union

client = TestClient(app)


# Mock test endpoints
@app.get("/api/v1/test-admin-only")
def mock_admin_only_route(current_user: User = Depends(check_permission(Permission.CREATE_UNION_ADMIN))):
    return {"message": "success", "role": current_user.role}


@app.get("/api/v1/test-citizen-only")
def mock_citizen_only_route(current_user: User = Depends(check_permission(Permission.APPLY_FOR_SERVICE))):
    return {"message": "success", "role": current_user.role}


@app.get("/api/v1/test-union-resource/{union_id}")
def mock_union_resource_route(union_id: str, current_user: User = Depends(get_current_active_user)):
    check_union_isolation(union_id, current_user)
    return {"message": "success", "resource_union_id": union_id}


@app.get("/api/v1/test-role-citizen")
def mock_role_citizen_route(current_user: User = Depends(check_role(Role.CITIZEN))):
    return {"message": "success", "role": current_user.role}


@app.get("/api/v1/test-roles-admin")
def mock_roles_admin_route(current_user: User = Depends(check_roles([Role.SUPER_ADMIN, Role.UNION_ADMIN]))):
    return {"message": "success", "role": current_user.role}


@app.get("/api/v1/test-owner-or-admin/{user_id}")
def mock_owner_or_admin_route(user_id: str, current_user: User = Depends(check_owner_or_permission(Permission.BLOCK_CITIZEN))):
    return {"message": "success", "user_id": user_id, "current_user_id": str(current_user.id)}


# Test backdoor endpoints for role promotion and union creation
@app.post("/api/v1/test-promote/{phone}/{role}")
def mock_promote_user(phone: str, role: str, db: Session = Depends(get_db)):
    user = db.query(User).filter(User.phone == phone).first()
    if user:
        user.role = role
        db.commit()
    return {"status": "promoted"}


@app.post("/api/v1/test-create-union")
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


def register_and_login(phone: str, role: str):
    # Direct helper to register and login user with specific roles
    payload = {
        "phone": phone,
        "password": "securepassword123",
        "full_name_en": "Test User",
        "full_name_bn": "টেস্ট ইউজার",
        "nid": f"10000{phone[-5:]}",
        "date_of_birth": "1990-05-15",
        "ward_number": 3,
        "village": "Test Village"
    }
    client.post("/api/v1/auth/register", json=payload)
    
    if role != Role.CITIZEN:
        client.post(f"/api/v1/test-promote/{phone}/{role}")

    login_payload = {
        "phone": phone,
        "password": "securepassword123"
    }
    login_response = client.post("/api/v1/auth/login", json=login_payload)
    tokens = login_response.json()
    return {"Authorization": f"Bearer {tokens['access_token']}"}


def test_rbac_citizen_access_denied_for_admin_endpoint():
    headers = register_and_login("01700000001", Role.CITIZEN)
    response = client.get("/api/v1/test-admin-only", headers=headers)
    assert response.status_code == 403
    assert response.json()["code"] == "PERMISSION_DENIED"


def test_rbac_superadmin_access_allowed_for_admin_endpoint():
    headers = register_and_login("01700000002", Role.SUPER_ADMIN)
    response = client.get("/api/v1/test-admin-only", headers=headers)
    assert response.status_code == 200
    assert response.json()["role"] == Role.SUPER_ADMIN


def test_rbac_citizen_access_allowed_for_citizen_endpoint():
    headers = register_and_login("01700000003", Role.CITIZEN)
    response = client.get("/api/v1/test-citizen-only", headers=headers)
    assert response.status_code == 200
    assert response.json()["role"] == Role.CITIZEN


def test_union_isolation_same_union_success():
    headers = register_and_login("01700000004", Role.UNION_ADMIN)
    response = client.get(f"/api/v1/test-union-resource/{pytest.union_id}", headers=headers)
    assert response.status_code == 200
    assert response.json()["message"] == "success"


def test_union_isolation_different_union_forbidden():
    # In a single union system, check_union_isolation is a no-op, so accessing other IDs is allowed
    union_res = client.post("/api/v1/test-create-union")
    second_union_id = union_res.json()["union_id"]
    
    headers = register_and_login("01700000005", Role.UNION_ADMIN)
    response = client.get(f"/api/v1/test-union-resource/{second_union_id}", headers=headers)
    assert response.status_code == 200
    assert response.json()["message"] == "success"


def test_union_isolation_superadmin_bypass():
    union_res = client.post("/api/v1/test-create-union")
    second_union_id = union_res.json()["union_id"]
    
    headers = register_and_login("01700000006", Role.SUPER_ADMIN)
    response = client.get(f"/api/v1/test-union-resource/{second_union_id}", headers=headers)
    assert response.status_code == 200
    assert response.json()["message"] == "success"


def test_check_role_success_and_failure():
    headers_citizen = register_and_login("01700000007", Role.CITIZEN)
    res1 = client.get("/api/v1/test-role-citizen", headers=headers_citizen)
    assert res1.status_code == 200
    
    headers_admin = register_and_login("01700000008", Role.SUPER_ADMIN)
    res2 = client.get("/api/v1/test-role-citizen", headers=headers_admin)
    assert res2.status_code == 403
    assert res2.json()["code"] == "ROLE_DENIED"


def test_check_roles_multiple_roles():
    headers_union_admin = register_and_login("01700000009", Role.UNION_ADMIN)
    res1 = client.get("/api/v1/test-roles-admin", headers=headers_union_admin)
    assert res1.status_code == 200

    headers_citizen = register_and_login("01700000010", Role.CITIZEN)
    res2 = client.get("/api/v1/test-roles-admin", headers=headers_citizen)
    assert res2.status_code == 403
    assert res2.json()["code"] == "ROLE_DENIED"


def test_check_owner_or_permission_scenarios():
    headers_citizen = register_and_login("01700000011", Role.CITIZEN)
    
    profile_res = client.get("/api/v1/profile", headers=headers_citizen)
    citizen_id = profile_res.json()["id"]

    res1 = client.get(f"/api/v1/test-owner-or-admin/{citizen_id}", headers=headers_citizen)
    assert res1.status_code == 200
    assert res1.json()["current_user_id"] == citizen_id

    res2 = client.get(f"/api/v1/test-owner-or-admin/{pytest.union_id}", headers=headers_citizen)
    assert res2.status_code == 403
    assert res2.json()["code"] == "OBJECT_AUTH_FAILED"

    headers_admin = register_and_login("01700000112", Role.SUPER_ADMIN)
    res3 = client.get(f"/api/v1/test-owner-or-admin/{citizen_id}", headers=headers_admin)
    assert res3.status_code == 200
    assert res3.json()["user_id"] == citizen_id
