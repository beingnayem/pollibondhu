import pytest
from sqlalchemy.orm import Session
from fastapi import Depends
from fastapi.testclient import TestClient
from app.main import app
from app.models.union import Union
from app.models.user import User
from app.models.service import ServiceForm, ServiceField, ServiceDocumentRequirement, ServiceWorkflowStep
from app.api.deps import get_db

client = TestClient(app)


def register_and_login_user(phone: str):
    payload = {
        "phone": phone,
        "password": "securepassword123",
        "full_name_en": f"User {phone[-4:]}",
        "full_name_bn": "টেস্ট ইউজার",
        "nid": f"20000{phone[-5:]}",
        "date_of_birth": "1990-05-15",
        "ward_number": 3,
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


@app.post("/api/v1/test-services-promote/{phone}/{role}")
def mock_services_promote_user(phone: str, role: str, db: Session = Depends(get_db)):
    user = db.query(User).filter(User.phone == phone).first()
    if user:
        user.role = role
        db.commit()
    return {"status": "promoted"}


def test_service_form_creation_and_retrieval(setup_database):
    # 1. Register users
    headers_citizen = register_and_login_user("01911111111")
    headers_admin = register_and_login_user("01911111112")
    
    # Promote admin user
    promote_res = client.post("/api/v1/test-services-promote/01911111112/UnionAdmin")
    assert promote_res.status_code == 200

    # 2. Citizen attempts to create a service template -> should fail with 403
    payload = {
        "title_en": "Trade License",
        "title_bn": "ট্রেড লাইসেন্স",
        "fee_amount": "500.00",
        "processing_time": "3 working days",
        "schema_definition": {"version": "1.0"},
        "is_active": True,
        "fields": [
            {
                "name": "business_name",
                "label_en": "Business Name",
                "label_bn": "ব্যবসার নাম",
                "field_type": "text",
                "is_required": True,
                "order": 1
            },
            {
                "name": "nid_number",
                "label_en": "NID Number",
                "label_bn": "এনআইডি নম্বর",
                "field_type": "NID",
                "is_required": True,
                "order": 0
            }
        ],
        "document_requirements": [
            {
                "name_en": "Holdings Tax Receipt",
                "name_bn": "হোল্ডিং ট্যাক্স রশিদ",
                "is_mandatory": True,
                "description_en": "Recent holding tax receipt copy",
                "description_bn": "সাম্প্রতিক হোল্ডিং ট্যাক্স রশিদের কপি"
            }
        ],
        "workflow_steps": [
            {
                "step_number": 2,
                "name_en": "Verification",
                "name_bn": "যাচাইকরণ",
                "responsible_role": "UnionAdmin",
                "description_en": "Verify details",
                "description_bn": "বিস্তারিত তথ্য যাচাই"
            },
            {
                "step_number": 1,
                "name_en": "Field Investigation",
                "name_bn": "জমিন তদন্ত",
                "responsible_role": "ServiceOfficer",
                "description_en": "Investigate physical location",
                "description_bn": "সরেজমিন অবস্থান তদন্ত"
            }
        ]
    }
    citizen_create_res = client.post("/api/v1/services", json=payload, headers=headers_citizen)
    assert citizen_create_res.status_code == 403

    # 3. Admin attempts to create service with negative fee -> should fail validation (422)
    invalid_payload = payload.copy()
    invalid_payload["fee_amount"] = "-10.00"
    invalid_fee_res = client.post("/api/v1/services", json=invalid_payload, headers=headers_admin)
    assert invalid_fee_res.status_code == 422

    # 4. Admin attempts to create service with empty document requirement name -> should fail validation (422)
    invalid_doc_payload = payload.copy()
    invalid_doc_payload["document_requirements"] = [
        {
            "name_en": "",
            "name_bn": "ট্যাক্স রশিদ",
            "is_mandatory": True
        }
    ]
    invalid_doc_res = client.post("/api/v1/services", json=invalid_doc_payload, headers=headers_admin)
    assert invalid_doc_res.status_code == 422

    # 5. Admin attempts to create service with invalid workflow responsible role -> should fail validation (422)
    invalid_role_payload = payload.copy()
    invalid_role_payload["workflow_steps"] = [
        {
            "step_number": 1,
            "name_en": "Field Investigation",
            "name_bn": "জমিন তদন্ত",
            "responsible_role": "Citizen",  # Invalid role for workflow approval step
            "description_en": "Citizen cannot approve"
        }
    ]
    invalid_role_res = client.post("/api/v1/services", json=invalid_role_payload, headers=headers_admin)
    assert invalid_role_res.status_code == 422

    # 6. Admin creates valid service template with fields, docs, and workflow steps -> should succeed (201)
    admin_create_res = client.post("/api/v1/services", json=payload, headers=headers_admin)
    assert admin_create_res.status_code == 201
    data = admin_create_res.json()
    assert data["id"] is not None
    assert data["title_en"] == "Trade License"
    assert data["processing_time"] == "3 working days"
    assert len(data["fields"]) == 2
    assert len(data["document_requirements"]) == 1
    assert len(data["workflow_steps"]) == 2

    # Public visitors can browse active services before signing in.
    public_list_res = client.get("/api/v1/services")
    assert public_list_res.status_code == 200
    assert public_list_res.json()[0]["title_en"] == "Trade License"
    
    # Assert workflow steps are loaded in correct sorted sequence (step_number=1 first, then step_number=2)
    assert data["workflow_steps"][0]["step_number"] == 1
    assert data["workflow_steps"][0]["responsible_role"] == "ServiceOfficer"
    assert data["workflow_steps"][1]["step_number"] == 2
    assert data["workflow_steps"][1]["responsible_role"] == "UnionAdmin"

    # 7. Fetch services list as citizen -> should contain the created service and nested objects in sorted sequence
    list_res = client.get("/api/v1/services", headers=headers_citizen)
    assert list_res.status_code == 200
    services = list_res.json()
    assert len(services) == 1
    assert services[0]["title_en"] == "Trade License"
    assert services[0]["fee_amount"] == "500.00"
    assert len(services[0]["fields"]) == 2
    assert len(services[0]["document_requirements"]) == 1
    assert len(services[0]["workflow_steps"]) == 2
    assert services[0]["workflow_steps"][0]["step_number"] == 1
    assert services[0]["workflow_steps"][1]["step_number"] == 2
