import pytest
from datetime import date
from fastapi import Depends
from fastapi.testclient import TestClient
from sqlalchemy import create_engine
from sqlalchemy.orm import sessionmaker
from sqlalchemy.pool import StaticPool
from app.main import app
from app.db.session import Base, get_db
from app.models.union import Union
from app.api.deps import get_current_active_user

client = TestClient(app)


# Add a protected test endpoint to verify the auth dependency
@app.get("/api/v1/test-protected")
def mock_protected_route(current_user=Depends(get_current_active_user)):
    return {"user_id": str(current_user.id), "phone": current_user.phone}





def test_register_citizen_success():
    # Test valid citizen registration
    payload = {
        "union_id": pytest.union_id,
        "phone": "01712345678",
        "password": "securepassword123",
        "full_name_en": "Rahim Uddin",
        "full_name_bn": "রহিম উদ্দিন",
        "nid": "1234567890",
        "brn": None,
        "date_of_birth": "1995-05-15",
        "ward_number": 3,
        "village": "Baniachong Village"
    }
    response = client.post("/api/v1/auth/register", json=payload)
    assert response.status_code == 201
    
    data = response.json()
    assert data["phone"] == "01712345678"
    assert data["role"] == "Citizen"
    assert data["profile"]["full_name_en"] == "Rahim Uddin"
    assert data["profile"]["nid"] == "1234567890"


def test_register_citizen_duplicate_phone():
    # Register first user
    payload1 = {
        "union_id": pytest.union_id,
        "phone": "01700000000",
        "password": "securepassword123",
        "full_name_en": "Citizen One",
        "full_name_bn": "নাগরিক এক",
        "nid": "1111111111",
        "date_of_birth": "1990-01-01",
        "ward_number": 1,
        "village": "Village A"
    }
    response1 = client.post("/api/v1/auth/register", json=payload1)
    assert response1.status_code == 201

    # Try registering second user with same phone
    payload2 = {
        "union_id": pytest.union_id,
        "phone": "01700000000",
        "password": "anotherpassword123",
        "full_name_en": "Citizen Two",
        "full_name_bn": "নাগরিক দুই",
        "brn": "22222222222222222",
        "date_of_birth": "1992-02-02",
        "ward_number": 2,
        "village": "Village B"
    }
    response2 = client.post("/api/v1/auth/register", json=payload2)
    assert response2.status_code == 400
    
    data = response2.json()
    assert data["code"] == "PHONE_ALREADY_EXISTS"


def test_register_citizen_missing_nid_and_brn():
    # Try registering with both NID and BRN set to null/missing
    payload = {
        "union_id": pytest.union_id,
        "phone": "01711111111",
        "password": "securepassword123",
        "full_name_en": "No ID Citizen",
        "full_name_bn": "আইডিহীন নাগরিক",
        "date_of_birth": "1990-01-01",
        "ward_number": 5,
        "village": "Village C"
    }
    response = client.post("/api/v1/auth/register", json=payload)
    # Pydantic validation fails, yielding 422 Unprocessable Entity
    assert response.status_code == 422
    
    data = response.json()
    assert data["code"] == "REQUEST_VALIDATION_FAILED"
    assert "Either National ID (NID) or Birth Registration Number" in data["detail"]


def test_register_citizen_underage_for_nid():
    # Registering NID requires at least 18 years of age
    today = date.today()
    underage_year = today.year - 15  # 15 years old
    dob = f"{underage_year}-01-01"

    payload = {
        "union_id": pytest.union_id,
        "phone": "01722222222",
        "password": "securepassword123",
        "full_name_en": "Young Citizen",
        "full_name_bn": "তরুণ নাগরিক",
        "nid": "9999999999",
        "date_of_birth": dob,
        "ward_number": 4,
        "village": "Village D"
    }
    response = client.post("/api/v1/auth/register", json=payload)
    assert response.status_code == 422
    
    data = response.json()
    assert "NID registration requires the citizen to be at least 18" in data["detail"]


def test_login_success():
    # Register a user
    payload = {
        "union_id": pytest.union_id,
        "phone": "01712345678",
        "password": "securepassword123",
        "full_name_en": "Rahim Uddin",
        "full_name_bn": "রহিম উদ্দিন",
        "nid": "1234567890",
        "date_of_birth": "1995-05-15",
        "ward_number": 3,
        "village": "Baniachong Village"
    }
    client.post("/api/v1/auth/register", json=payload)

    # Perform login
    login_payload = {
        "phone": "01712345678",
        "password": "securepassword123"
    }
    response = client.post("/api/v1/auth/login", json=login_payload)
    assert response.status_code == 200
    
    data = response.json()
    assert "access_token" in data
    assert "refresh_token" in data
    assert data["token_type"] == "bearer"


def test_login_invalid_credentials():
    # Register a user
    payload = {
        "union_id": pytest.union_id,
        "phone": "01712345678",
        "password": "securepassword123",
        "full_name_en": "Rahim Uddin",
        "full_name_bn": "রহিম উদ্দিন",
        "nid": "1234567890",
        "date_of_birth": "1995-05-15",
        "ward_number": 3,
        "village": "Baniachong Village"
    }
    client.post("/api/v1/auth/register", json=payload)

    # Login with wrong password
    login_payload = {
        "phone": "01712345678",
        "password": "wrongpassword"
    }
    response = client.post("/api/v1/auth/login", json=login_payload)
    assert response.status_code == 400
    
    data = response.json()
    assert data["code"] == "INVALID_CREDENTIALS"


def test_token_refresh_success():
    # Register and login
    payload = {
        "union_id": pytest.union_id,
        "phone": "01712345678",
        "password": "securepassword123",
        "full_name_en": "Rahim Uddin",
        "full_name_bn": "রহিম উদ্দিন",
        "nid": "1234567890",
        "date_of_birth": "1995-05-15",
        "ward_number": 3,
        "village": "Baniachong Village"
    }
    client.post("/api/v1/auth/register", json=payload)

    login_payload = {
        "phone": "01712345678",
        "password": "securepassword123"
    }
    login_response = client.post("/api/v1/auth/login", json=login_payload)
    tokens = login_response.json()
    refresh_token = tokens["refresh_token"]

    # Exchange refresh token
    refresh_payload = {
        "refresh_token": refresh_token
    }
    response = client.post("/api/v1/auth/refresh", json=refresh_payload)
    assert response.status_code == 200
    
    data = response.json()
    assert "access_token" in data
    assert data["refresh_token"] == refresh_token


def test_protected_route_dependency():
    # Register and login
    payload = {
        "union_id": pytest.union_id,
        "phone": "01712345678",
        "password": "securepassword123",
        "full_name_en": "Rahim Uddin",
        "full_name_bn": "রহিম উদ্দিন",
        "nid": "1234567890",
        "date_of_birth": "1995-05-15",
        "ward_number": 3,
        "village": "Baniachong Village"
    }
    client.post("/api/v1/auth/register", json=payload)

    login_payload = {
        "phone": "01712345678",
        "password": "securepassword123"
    }
    login_response = client.post("/api/v1/auth/login", json=login_payload)
    tokens = login_response.json()
    access_token = tokens["access_token"]

    # Request protected route without auth token
    response_unauth = client.get("/api/v1/test-protected")
    assert response_unauth.status_code == 401

    # Request protected route with valid auth token header
    headers = {"Authorization": f"Bearer {access_token}"}
    response_auth = client.get("/api/v1/test-protected", headers=headers)
    assert response_auth.status_code == 200
    
    data = response_auth.json()
    assert data["phone"] == "01712345678"


def test_logout_success():
    # Register and login
    payload = {
        "union_id": pytest.union_id,
        "phone": "01712345678",
        "password": "securepassword123",
        "full_name_en": "Rahim Uddin",
        "full_name_bn": "রহিম উদ্দিন",
        "nid": "1234567890",
        "date_of_birth": "1995-05-15",
        "ward_number": 3,
        "village": "Baniachong Village"
    }
    client.post("/api/v1/auth/register", json=payload)

    login_payload = {
        "phone": "01712345678",
        "password": "securepassword123"
    }
    login_response = client.post("/api/v1/auth/login", json=login_payload)
    tokens = login_response.json()
    access_token = tokens["access_token"]
    refresh_token = tokens["refresh_token"]

    # Perform logout
    logout_payload = {
        "refresh_token": refresh_token
    }
    headers = {"Authorization": f"Bearer {access_token}"}
    logout_response = client.post("/api/v1/auth/logout", json=logout_payload, headers=headers)
    assert logout_response.status_code == 200
    assert "Successfully logged out" in logout_response.json()["message"]

    # 1. Verify access token is blacklisted (should fail access)
    protected_response = client.get("/api/v1/test-protected", headers=headers)
    assert protected_response.status_code == 401

    # 2. Verify refresh token is blacklisted (should fail refresh)
    refresh_payload = {
        "refresh_token": refresh_token
    }
    refresh_response = client.post("/api/v1/auth/refresh", json=refresh_payload)
    assert refresh_response.status_code == 401


def test_password_reset_success():
    # Register citizen
    payload = {
        "union_id": pytest.union_id,
        "phone": "01712345678",
        "password": "securepassword123",
        "full_name_en": "Rahim Uddin",
        "full_name_bn": "রহিম উদ্দিন",
        "nid": "1234567890",
        "date_of_birth": "1995-05-15",
        "ward_number": 3,
        "village": "Baniachong Village"
    }
    client.post("/api/v1/auth/register", json=payload)

    # Request password reset
    req_payload = {"phone": "01712345678"}
    req_response = client.post("/api/v1/auth/password-reset/request", json=req_payload)
    assert req_response.status_code == 200
    
    req_data = req_response.json()
    assert "reset_token" in req_data
    reset_token = req_data["reset_token"]

    # Confirm password reset
    conf_payload = {
        "reset_token": reset_token,
        "new_password": "newsecurepassword456"
    }
    conf_response = client.post("/api/v1/auth/password-reset/confirm", json=conf_payload)
    assert conf_response.status_code == 200

    # Try logging in with new password
    login_payload = {
        "phone": "01712345678",
        "password": "newsecurepassword456"
    }
    login_response = client.post("/api/v1/auth/login", json=login_payload)
    assert login_response.status_code == 200

    # Verify reset token is blacklisted and cannot be reused
    conf_response_retry = client.post("/api/v1/auth/password-reset/confirm", json=conf_payload)
    assert conf_response_retry.status_code == 400


def test_password_reset_enumeration_protection():
    # Request password reset for unregistered number
    req_payload = {"phone": "01700000000"}  # unregistered
    req_response = client.post("/api/v1/auth/password-reset/request", json=req_payload)
    
    # Assert successful status code and valid dummy reset_token generated (prevents enumeration)
    assert req_response.status_code == 200
    req_data = req_response.json()
    assert "reset_token" in req_data
    dummy_token = req_data["reset_token"]

    # Confirm password reset with dummy token
    conf_payload = {
        "reset_token": dummy_token,
        "new_password": "dummysecurepassword123"
    }
    conf_response = client.post("/api/v1/auth/password-reset/confirm", json=conf_payload)
    
    # Assert confirm returns 200 (prevents timings & enumeration)
    assert conf_response.status_code == 200
    
    # Verify login with the phone still fails (actual user was never updated)
    login_payload = {
        "phone": "01700000000",
        "password": "dummysecurepassword123"
    }
    login_response = client.post("/api/v1/auth/login", json=login_payload)
    assert login_response.status_code == 400
