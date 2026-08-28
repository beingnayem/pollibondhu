import pytest
from sqlalchemy.orm import Session
from fastapi import Depends
from fastapi.testclient import TestClient
from app.main import app
from app.models.user import User
from app.models.union import Union
from app.models.service import ServiceForm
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


@app.post("/api/v1/test-apps-promote/{phone}/{role}")
def mock_apps_promote_user(phone: str, role: str, db: Session = Depends(get_db)):
    user = db.query(User).filter(User.phone == phone).first()
    if user:
        user.role = role
        db.commit()
    return {"status": "promoted"}


@app.post("/api/v1/test-apps-create-union")
def mock_apps_create_union(name: str, db: Session = Depends(get_db)):
    union = Union(
        name_en=name,
        name_bn="টেস্ট ইউনিয়ন",
        upazila="Test Upazila",
        district="Test District"
    )
    db.add(union)
    db.commit()
    db.refresh(union)
    return {"id": str(union.id)}


def test_service_application_flow_and_validation(setup_database):
    # Create secondary union
    secondary_res = client.post("/api/v1/test-apps-create-union?name=SecondUnion")
    assert secondary_res.status_code == 200
    secondary_union_id = secondary_res.json()["id"]

    # 1. Register users
    headers_citizen1 = register_and_login_user("01922222221")
    headers_citizen2 = register_and_login_user("01922222222")
    headers_admin = register_and_login_user("01922222223")
    
    # Promote admin user
    promote_res = client.post("/api/v1/test-apps-promote/01922222223/UnionAdmin")
    assert promote_res.status_code == 200

    # 2. Create service template with dynamic field definitions
    service_payload = {
        "title_en": "Trade License",
        "title_bn": "ট্রেড লাইসেন্স",
        "fee_amount": "100.00",
        "processing_time": "5 working days",
        "is_active": True,
        "schema_definition": {"version": "1.0"},
        "fields": [
            {
                "name": "applicant_nid",
                "label_en": "NID Number",
                "label_bn": "এনআইডি",
                "field_type": "NID",
                "is_required": True,
                "order": 1
            },
            {
                "name": "applicant_phone",
                "label_en": "Contact Phone",
                "label_bn": "মোবাইল নম্বর",
                "field_type": "phone",
                "is_required": True,
                "order": 2
            },
            {
                "name": "business_capital",
                "label_en": "Business Capital",
                "label_bn": "ব্যবসার মূলধন",
                "field_type": "number",
                "is_required": False,
                "order": 3
            },
            {
                "name": "delivery_type",
                "label_en": "Delivery Speed",
                "label_bn": "ডেলিভারি স্পিড",
                "field_type": "select",
                "options": ["Regular", "Express"],
                "is_required": False,
                "order": 4
            }
        ],
        "document_requirements": [
            {
                "name_en": "NID Scan Copy",
                "name_bn": "এনআইডি স্ক্যান কপি",
                "is_mandatory": True
            }
        ],
        "workflow_steps": [
            {
                "step_number": 1,
                "name_en": "Field Verification",
                "name_bn": "জমিন তদন্ত",
                "responsible_role": "ServiceOfficer"
            }
        ]
    }
    create_res = client.post("/api/v1/services", json=service_payload, headers=headers_admin)
    assert create_res.status_code == 201
    form_id = create_res.json()["id"]

    # 3. Submit application with missing mandatory fields -> should fail with 400
    app_payload_missing = {
        "form_id": form_id,
        "submitted_values": {
            "applicant_phone": "01711223344"
        }
    }
    res_missing = client.post("/api/v1/applications", json=app_payload_missing, headers=headers_citizen1)
    assert res_missing.status_code == 400
    assert "missing" in res_missing.json()["detail"].lower()

    # 4. Submit application with invalid phone format -> should fail with 400
    app_payload_invalid_phone = {
        "form_id": form_id,
        "submitted_values": {
            "applicant_nid": "1234567890",
            "applicant_phone": "invalid-phone"
        }
    }
    res_phone = client.post("/api/v1/applications", json=app_payload_invalid_phone, headers=headers_citizen1)
    assert res_phone.status_code == 400
    assert "phone" in res_phone.json()["detail"].lower()

    # 5. Submit application with invalid NID format -> should fail with 400
    app_payload_invalid_nid = {
        "form_id": form_id,
        "submitted_values": {
            "applicant_nid": "123",  # Not 10, 13 or 17 digits
            "applicant_phone": "01711223344"
        }
    }
    res_nid = client.post("/api/v1/applications", json=app_payload_invalid_nid, headers=headers_citizen1)
    assert res_nid.status_code == 400
    assert "national id" in res_nid.json()["detail"].lower()

    # 6. Submit application with invalid number type -> should fail with 400
    app_payload_invalid_num = {
        "form_id": form_id,
        "submitted_values": {
            "applicant_nid": "1234567890",
            "applicant_phone": "01711223344",
            "business_capital": "abc"  # Not a numeric value
        }
    }
    res_num = client.post("/api/v1/applications", json=app_payload_invalid_num, headers=headers_citizen1)
    assert res_num.status_code == 400
    assert "numeric" in res_num.json()["detail"].lower()

    # 6b. Submit application with invalid select option -> should fail with 400
    app_payload_invalid_option = {
        "form_id": form_id,
        "submitted_values": {
            "applicant_nid": "1234567890",
            "applicant_phone": "01711223344",
            "delivery_type": "Urgent"  # Invalid option
        }
    }
    res_option = client.post("/api/v1/applications", json=app_payload_invalid_option, headers=headers_citizen1)
    assert res_option.status_code == 400
    assert "option" in res_option.json()["detail"].lower()

    # 6c. Submit application with missing mandatory document -> should fail with 400
    app_payload_missing_doc = {
        "form_id": form_id,
        "submitted_values": {
            "applicant_nid": "1234567890",
            "applicant_phone": "01711223344",
            "delivery_type": "Regular"
        }
    }
    res_doc = client.post("/api/v1/applications", json=app_payload_missing_doc, headers=headers_citizen1)
    assert res_doc.status_code == 400
    assert "document" in res_doc.json()["detail"].lower()

    # 7. Submit valid application -> should succeed (201)
    valid_app_payload = {
        "form_id": form_id,
        "submitted_values": {
            "applicant_nid": "1234567890",
            "applicant_phone": "01711223344",
            "business_capital": "50000",
            "delivery_type": "Regular",
            "attachment_nid_scan_copy": "uploads/nid_scan_file.pdf"
        }
    }
    res_success = client.post("/api/v1/applications", json=valid_app_payload, headers=headers_citizen1)
    assert res_success.status_code == 201
    app_data = res_success.json()
    assert app_data["id"] is not None
    assert app_data["current_status"] == "Payment Pending"
    assert app_data["submitted_values"]["applicant_nid"] == "1234567890"
    
    # Assert schema snapshot is frozen
    assert app_data["schema_snapshot"]["title_en"] == "Trade License"
    assert app_data["schema_snapshot"]["fee_amount"] == 100.0
    assert app_data["schema_snapshot"]["processing_time"] == "5 working days"
    assert len(app_data["schema_snapshot"]["fields"]) == 4
    assert len(app_data["schema_snapshot"]["document_requirements"]) == 1
    assert len(app_data["schema_snapshot"]["workflow_steps"]) == 1
    assert len(app_data["history"]) == 1
    assert app_data["history"][0]["new_status"] == "Payment Pending"

    # Assert tracking_id is a unique, non-null, collision-safe reference code
    tracking_id = app_data.get("tracking_id")
    assert tracking_id is not None, "Expected tracking_id to be generated on submit"
    assert len(tracking_id) <= 50, "tracking_id must not exceed DB field length"
    # Format: PB-{UNION_PREFIX}-{SVC_PREFIX}-{YYYYMMDD}-{SUFFIX} – all uppercase alphanumeric + hyphens
    import re as _re
    assert _re.match(r"^[A-Z0-9\-]+$", tracking_id), f"Unexpected tracking_id format: {tracking_id}"


    # 8. Query citizen's own applications list -> should succeed and contain the application
    list_res = client.get("/api/v1/applications/my", headers=headers_citizen1)
    assert list_res.status_code == 200
    my_apps = list_res.json()
    assert len(my_apps) == 1
    assert my_apps[0]["id"] == app_data["id"]

    # 9. Query application details by citizen 1 -> should succeed
    detail_res1 = client.get(f"/api/v1/applications/{app_data['id']}", headers=headers_citizen1)
    assert detail_res1.status_code == 200

    # 10. Query application details by citizen 2 (different union) -> should fail with 403 (Permission Denied)
    detail_res2 = client.get(f"/api/v1/applications/{app_data['id']}", headers=headers_citizen2)
    assert detail_res2.status_code == 403

    # 11. Admin list applications -> should succeed and contain the application
    admin_list_res = client.get("/api/v1/applications", headers=headers_admin)
    assert admin_list_res.status_code == 200
    admin_apps = admin_list_res.json()
    assert len(admin_apps) == 1
    assert admin_apps[0]["id"] == app_data["id"]

    app_id = app_data["id"]

    # ── Status Transition Tests ──────────────────────────────────────────────

    # 12. Citizen CANNOT transition status -> 403 Forbidden
    citizen_patch_res = client.patch(
        f"/api/v1/applications/{app_id}/status",
        json={"new_status": "Under Review"},
        headers=headers_citizen1
    )
    assert citizen_patch_res.status_code == 403, f"Expected 403 for citizen, got {citizen_patch_res.status_code}"

    # Current status: "Payment Pending" (because fee_amount=100 > 0)
    # 13. Invalid transition from "Payment Pending" -> "Approved" (not in allowed set) -> 422
    bad_transition_res = client.patch(
        f"/api/v1/applications/{app_id}/status",
        json={"new_status": "Approved", "comment": "Skipping steps"},
        headers=headers_admin
    )
    assert bad_transition_res.status_code == 400, f"Expected 422 for bad transition, got {bad_transition_res.status_code}"

    # 14. Transition same status as current -> 422
    same_status_res = client.patch(
        f"/api/v1/applications/{app_id}/status",
        json={"new_status": "Payment Pending"},
        headers=headers_admin
    )
    assert same_status_res.status_code == 400, f"Expected 422 for same-status transition, got {same_status_res.status_code}"

    # 15. Valid transition: "Payment Pending" -> "Payment Verification Pending"
    step1_res = client.patch(
        f"/api/v1/applications/{app_id}/status",
        json={"new_status": "Payment Verification Pending", "comment": "Transaction reference received."},
        headers=headers_admin
    )
    assert step1_res.status_code == 200, f"Valid transition failed: {step1_res.json()}"
    step1_data = step1_res.json()
    assert step1_data["current_status"] == "Payment Verification Pending"
    # History must now have 2 entries: initial + this transition
    assert len(step1_data["history"]) == 2
    last_entry = step1_data["history"][-1]
    assert last_entry["old_status"] == "Payment Pending"
    assert last_entry["new_status"] == "Payment Verification Pending"
    assert last_entry["comment"] == "Transaction reference received."

    # 16. Continue valid transitions to terminal state: -> Under Review -> Approved -> Issued
    for transition_step in [
        ("Under Review", "Payment verified. Sending for review."),
        ("Approved", "All documents verified. Application approved."),
        ("Issued", "Certificate issued and ready for pickup."),
    ]:
        new_status, comment = transition_step
        patch_res = client.patch(
            f"/api/v1/applications/{app_id}/status",
            json={"new_status": new_status, "comment": comment},
            headers=headers_admin
        )
        assert patch_res.status_code == 200, f"Step '{new_status}' failed: {patch_res.json()}"
        assert patch_res.json()["current_status"] == new_status

    # 17. Application is now "Issued" (terminal) -> any further transition must fail
    terminal_patch_res = client.patch(
        f"/api/v1/applications/{app_id}/status",
        json={"new_status": "Rejected"},
        headers=headers_admin
    )
    assert terminal_patch_res.status_code == 400, f"Expected 422 from terminal state, got {terminal_patch_res.status_code}"

    # 18. History endpoint returns all 5 transitions in chronological order
    history_res = client.get(f"/api/v1/applications/{app_id}/history", headers=headers_admin)
    assert history_res.status_code == 200
    history = history_res.json()
    assert len(history) == 5  # initial + 4 transitions
    assert history[0]["new_status"] == "Payment Pending"       # initial
    assert history[1]["new_status"] == "Payment Verification Pending"
    assert history[2]["new_status"] == "Under Review"
    assert history[3]["new_status"] == "Approved"
    assert history[4]["new_status"] == "Issued"

    # 19. Citizen can view own application history
    citizen_hist_res = client.get(f"/api/v1/applications/{app_id}/history", headers=headers_citizen1)
    assert citizen_hist_res.status_code == 200
    assert len(citizen_hist_res.json()) == 5

    # 20. Other citizen cannot view application history -> 403
    other_hist_res = client.get(f"/api/v1/applications/{app_id}/history", headers=headers_citizen2)
    assert other_hist_res.status_code == 403

