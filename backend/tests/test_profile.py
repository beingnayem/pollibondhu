import io
import os
import shutil
import pytest
from datetime import date
from fastapi.testclient import TestClient
from sqlalchemy import create_engine
from sqlalchemy.orm import sessionmaker
from sqlalchemy.pool import StaticPool
from app.main import app
from app.db.session import Base, get_db
from app.models.union import Union

client = TestClient(app)


@pytest.fixture(autouse=True)
def clean_static_folder():
    yield
    if os.path.exists("static"):
        shutil.rmtree("static")


def get_auth_headers(phone: str = "01712345678"):
    # Registers and logs in a test user, returning auth headers
    payload = {
        "phone": phone,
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
        "phone": phone,
        "password": "securepassword123"
    }
    login_response = client.post("/api/v1/auth/login", json=login_payload)
    tokens = login_response.json()
    return {"Authorization": f"Bearer {tokens['access_token']}"}


def test_get_profile_success():
    headers = get_auth_headers()
    
    response = client.get("/api/v1/profile", headers=headers)
    assert response.status_code == 200
    
    data = response.json()
    assert data["phone"] == "01712345678"
    assert data["profile"]["full_name_en"] == "Rahim Uddin"
    assert data["profile"]["ward_number"] == 3


def test_update_profile_success():
    headers = get_auth_headers()

    update_payload = {
        "full_name_en": "Rahim Uddin Updated",
        "ward_number": 5,
        "village": "New Baniachong Area"
    }
    response = client.put("/api/v1/profile", json=update_payload, headers=headers)
    assert response.status_code == 200
    
    data = response.json()
    assert data["profile"]["full_name_en"] == "Rahim Uddin Updated"
    assert data["profile"]["ward_number"] == 5
    assert data["profile"]["village"] == "New Baniachong Area"
    # Immutable NID remains unchanged
    assert data["profile"]["nid"] == "1234567890"


def test_upload_profile_picture_success():
    headers = get_auth_headers()

    # Generate a dummy PNG image payload
    file_content = b"\x89PNG\r\n\x1a\n\x00\x00\x00\rIHDR\x00\x00\x00\x01\x00\x00\x00\x01\x08\x06\x00\x00\x00\x1f\x15\xc4\x89\x00\x00\x00\nIDATx\x9cc\x00\x01\x00\x00\x05\x00\x01\r\n-\xb4\x00\x00\x00\x00IEND\xaeB`\x82"
    file_payload = {"file": ("avatar.png", io.BytesIO(file_content), "image/png")}

    response = client.post("/api/v1/profile/picture", files=file_payload, headers=headers)
    assert response.status_code == 200
    
    data = response.json()
    assert "/api/static/profile_pictures/profile_" in data["profile"]["profile_picture_url"]
    
    # Assert file actually written to local static directory
    filepath = data["profile"]["profile_picture_url"].replace("/api/", "")
    assert os.path.exists(filepath)


def test_upload_profile_picture_invalid_type():
    headers = get_auth_headers()

    # Try uploading a text file
    file_payload = {"file": ("document.txt", io.BytesIO(b"illegal text"), "text/plain")}

    response = client.post("/api/v1/profile/picture", files=file_payload, headers=headers)
    assert response.status_code == 400
    
    data = response.json()
    assert data["code"] == "INVALID_FILE_TYPE"


def test_update_profile_unauthorized():
    # Attempting to access profile without auth headers yields 401
    response = client.get("/api/v1/profile")
    assert response.status_code == 401
