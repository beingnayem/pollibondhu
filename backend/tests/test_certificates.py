import os
import pytest
from fastapi import Depends
from fastapi.testclient import TestClient
from sqlalchemy.orm import Session
from app.main import app
from app.models.user import User
from app.models.union import Union
from app.models.service import ServiceForm
from app.models.application import ServiceApplication
from app.models.certificate import Certificate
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

@app.post("/api/v1/test-cert-promote/{phone}/{role}")
def mock_cert_promote(phone: str, role: str, db: Session = Depends(get_db)):
    user = db.query(User).filter(User.phone == phone).first()
    if user:
        user.role = role
        db.commit()
    return {"status": "promoted"}

def test_certificate_issuance_and_verification_flow(setup_database):
    # 1. Register and promote admin, register citizen 1 & citizen 2
    headers_admin = register_and_login_user("01999999991")
    client.post("/api/v1/test-cert-promote/01999999991/UnionAdmin")

    headers_citizen1 = register_and_login_user("01999999992")
    headers_citizen2 = register_and_login_user("01999999993")

    # 2. Admin creates a service form with a certificate template
    template_payload = {
        "title_en": "Trade License",
        "title_bn": "ট্রেড লাইসেন্স",
        "fee_amount": "0.00", # No fee to skip payment and verify transition easily
        "processing_time": "3 days",
        "is_active": True,
        "schema_definition": {"version": "1.0"},
        "fields": [
            {
                "name": "business_name",
                "label_en": "Business Name",
                "label_bn": "ব্যবসার নাম",
                "field_type": "text",
                "is_required": True,
                "order": 1
            }
        ],
        "document_requirements": [],
        "workflow_steps": [],
        "certificate_template": {
            "title_en": "Trade License Certificate",
            "title_bn": "ট্রেড লাইসেন্স সনদপত্র",
            "template_text_en": "This is to certify that {applicant_name_en} owns {business_name}.",
            "template_text_bn": "এই মর্মে প্রত্যয়ন করা যাচ্ছে যে {applicant_name_bn} {business_name} এর মালিক।",
            "footer_text_en": "Issued by Union Parishad.",
            "footer_text_bn": "ইউনিয়ন পরিষদ দ্বারা অনুমোদিত।"
        }
    }

    create_res = client.post("/api/v1/services", json=template_payload, headers=headers_admin)
    assert create_res.status_code == 201
    form_id = create_res.json()["id"]

    # 3. Citizen 1 submits an application
    app_payload = {
        "form_id": form_id,
        "submitted_values": {
            "business_name": "Rahim Store"
        }
    }
    app_res = client.post("/api/v1/applications", json=app_payload, headers=headers_citizen1)
    assert app_res.status_code == 201
    app_id = app_res.json()["id"]
    # Since fee is 0, status is immediately "Submitted" instead of "Payment Pending"
    assert app_res.json()["current_status"] == "Submitted"

    # 4. Admin transitions status: Submitted -> Under Review -> Approved -> Issued
    transition_sequence = ["Under Review", "Approved", "Issued"]
    for status_step in transition_sequence:
        transition_res = client.patch(
            f"/api/v1/applications/{app_id}/status",
            json={"new_status": status_step, "comment": f"Moving to {status_step}"},
            headers=headers_admin
        )
        assert transition_res.status_code == 200, f"Failed at {status_step}"

    # 5. Retrieve application and assert certificate object is populated
    app_details = client.get(f"/api/v1/applications", headers=headers_admin).json()
    # Find our application
    app_item = next(item for item in app_details if item["id"] == str(app_id))
    assert app_item["current_status"] == "Issued"
    assert app_item["certificate"] is not None
    
    cert_data = app_item["certificate"]
    assert cert_data["certificate_number"].startswith("UP-")
    assert cert_data["verification_token"] is not None
    assert cert_data["pdf_url"] is not None
    assert cert_data["qr_code_url"] is not None

    token = cert_data["verification_token"]
    cert_num = cert_data["certificate_number"]

    # Verify physical file existence
    pdf_filename = f"{cert_num}.pdf"
    qr_filename = f"{cert_num}.png"
    assert os.path.exists(os.path.join("static", "certificates", pdf_filename))
    assert os.path.exists(os.path.join("static", "qrcodes", qr_filename))

    # 6. Verify certificate via public endpoint
    verify_res = client.get(f"/api/v1/certificates/verify?token={token}")
    assert verify_res.status_code == 200
    verify_data = verify_res.json()
    assert verify_data["certificate_number"] == cert_num
    assert verify_data["service_title_en"] == "Trade License"
    assert "Rahim Store" in verify_data["recipient_name_en"] or "User 9992" in verify_data["recipient_name_en"]
    # Ensure sensitive fields like NID or phone are NOT in public response schema
    assert "nid" not in verify_data
    assert "phone" not in verify_data

    # 7. Citizen 1 downloads certificate (succeeds)
    download_c1_res = client.get(f"/api/v1/certificates/download/{app_id}", headers=headers_citizen1)
    assert download_c1_res.status_code == 200
    assert download_c1_res.headers["content-type"] == "application/pdf"

    # 8. Admin downloads certificate (succeeds)
    download_admin_res = client.get(f"/api/v1/certificates/download/{app_id}", headers=headers_admin)
    assert download_admin_res.status_code == 200

    # 9. Citizen 2 attempts to download Citizen 1's certificate (fails 403)
    download_c2_res = client.get(f"/api/v1/certificates/download/{app_id}", headers=headers_citizen2)
    assert download_c2_res.status_code == 403

    # Clean up generated files
    if os.path.exists(os.path.join("static", "certificates", pdf_filename)):
        os.remove(os.path.join("static", "certificates", pdf_filename))
    if os.path.exists(os.path.join("static", "qrcodes", qr_filename)):
        os.remove(os.path.join("static", "qrcodes", qr_filename))
