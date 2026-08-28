import pytest
from fastapi import Depends
from fastapi.testclient import TestClient
from sqlalchemy.orm import Session
from app.main import app
from app.models.user import User
from app.models.union import Union
from app.models.service import ServiceForm
from app.models.application import ServiceApplication
from app.models.payment import Payment
from app.api.deps import get_db

client = TestClient(app)


# ── Helpers ────────────────────────────────────────────────────────────────────

def register_and_login(phone: str, union_id: str = None):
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
    res = client.post("/api/v1/auth/login", json={"phone": phone, "password": "securepassword123"})
    return {"Authorization": f"Bearer {res.json()['access_token']}"}


@app.post("/api/v1/test-pay-promote/{phone}/{role}")
def mock_pay_promote(phone: str, role: str, db: Session = Depends(get_db)):
    user = db.query(User).filter(User.phone == phone).first()
    if user:
        user.role = role
        db.commit()
    return {"status": "ok"}


@app.post("/api/v1/test-pay-create-union")
def mock_pay_create_union(name: str, bkash: str = "01700000000", db: Session = Depends(get_db)):
    union = Union(
        name_en=name, name_bn="ইউনিয়ন",
        upazila="Test", district="Test",
        bkash_number=bkash, nagad_number="01800000000"
    )
    db.add(union)
    db.commit()
    return {"id": str(union.id)}


@app.post("/api/v1/test-pay-create-form")
def mock_pay_create_form(fee: float, db: Session = Depends(get_db)):
    form = ServiceForm(
        title_en="Payment Test Service",
        title_bn="পেমেন্ট টেস্ট",
        fee_amount=fee,
        schema_definition={"fields": []},
        is_active=True
    )
    db.add(form)
    db.commit()
    return {"id": str(form.id)}


# ── Test: Full lifecycle ───────────────────────────────────────────────────────

def test_payment_lifecycle_with_validation():
    """Happy path + key boundary checks in one flow."""

    # Setup
    union_res = client.post("/api/v1/test-pay-create-union?name=DhakaUnion1")
    union_id = union_res.json()["id"]

    citizen = register_and_login("01711000001", union_id)
    admin = register_and_login("01711000002", union_id)
    client.post("/api/v1/test-pay-promote/01711000002/UnionAdmin")

    form_res = client.post(f"/api/v1/test-pay-create-form?fee=75.00")
    form_id = form_res.json()["id"]

    app_res = client.post("/api/v1/applications", json={"form_id": form_id, "submitted_values": {}}, headers=citizen)
    assert app_res.status_code == 201
    app_id = app_res.json()["id"]
    assert app_res.json()["current_status"] == "Payment Pending"

    # ── Validation: wrong amount ─────────────────────────────────────────────
    wrong_amount_res = client.post("/api/v1/payments", json={
        "application_id": app_id,
        "method": "bKash",
        "amount": 50.00,   # should be 75.00
        "transaction_id": "ABCD1234XY"
    }, headers=citizen)
    assert wrong_amount_res.status_code == 400
    assert "AMOUNT_MISMATCH" in wrong_amount_res.json().get("code", "")

    # ── Validation: invalid method ───────────────────────────────────────────
    bad_method_res = client.post("/api/v1/payments", json={
        "application_id": app_id,
        "method": "Cash",   # not whitelisted
        "amount": 75.00,
        "transaction_id": "ABCD1234XY"
    }, headers=citizen)
    assert bad_method_res.status_code == 422  # Pydantic field validator

    # ── Validation: TxID too short / invalid chars ───────────────────────────
    bad_txid_res = client.post("/api/v1/payments", json={
        "application_id": app_id,
        "method": "bKash",
        "amount": 75.00,
        "transaction_id": "A1"   # too short
    }, headers=citizen)
    assert bad_txid_res.status_code == 422  # Pydantic field validator

    bad_char_res = client.post("/api/v1/payments", json={
        "application_id": app_id,
        "method": "bKash",
        "amount": 75.00,
        "transaction_id": "TX-1234567"   # hyphen not allowed
    }, headers=citizen)
    assert bad_char_res.status_code == 422

    # ── Happy path: correct submission ───────────────────────────────────────
    pay_res = client.post("/api/v1/payments", json={
        "application_id": app_id,
        "method": "bKash",
        "amount": 75.00,
        "transaction_id": "ABCD1234XY"
    }, headers=citizen)
    assert pay_res.status_code == 201
    pay_data = pay_res.json()
    assert pay_data["status"] == "Pending"
    assert pay_data["transaction_id"] == "ABCD1234XY"
    payment_id = pay_data["id"]

    # Application transitions to Verification Pending
    apps = client.get("/api/v1/applications/my", headers=citizen)
    app_status = next(a for a in apps.json() if a["id"] == app_id)
    assert app_status["current_status"] == "Payment Verification Pending"

    # Create second application to test duplicate TxID on a payable application
    app_res_2 = client.post("/api/v1/applications", json={"form_id": form_id, "submitted_values": {}}, headers=citizen)
    assert app_res_2.status_code == 201
    app_id_2 = app_res_2.json()["id"]

    # ── Validation: duplicate TxID ───────────────────────────────────────────
    dup_res = client.post("/api/v1/payments", json={
        "application_id": app_id_2,
        "method": "bKash",
        "amount": 75.00,
        "transaction_id": "ABCD1234XY"   # same TxID
    }, headers=citizen)
    assert dup_res.status_code == 400
    assert "DUPLICATE_TRANSACTION_ID" in dup_res.json().get("code", "")

    # ── Validation: already has a pending payment ────────────────────────────
    # Application is now in Verification Pending, not Payment Pending,
    # so any new submission should fail with INVALID_APPLICATION_STATUS
    another_pay_res = client.post("/api/v1/payments", json={
        "application_id": app_id,
        "method": "Nagad",
        "amount": 75.00,
        "transaction_id": "ZZZZ9999AA"
    }, headers=citizen)
    assert another_pay_res.status_code == 400

    # ── Verify the payment ───────────────────────────────────────────────────
    verify_res = client.patch(f"/api/v1/payments/{payment_id}/verify",
        json={"status": "VERIFIED"},
        headers=admin
    )
    assert verify_res.status_code == 200
    assert verify_res.json()["status"] == "VERIFIED"

    final_apps = client.get("/api/v1/applications/my", headers=citizen)
    final_app = next(a for a in final_apps.json() if a["id"] == app_id)
    assert final_app["current_status"] == "Under Review"


def test_payment_rejection_requires_reason():
    """Rejecting a payment without a reason must be a 422."""

    union_res = client.post("/api/v1/test-pay-create-union?name=RajshahiUnion2")
    union_id = union_res.json()["id"]

    citizen = register_and_login("01711000003", union_id)
    admin = register_and_login("01711000004", union_id)
    client.post("/api/v1/test-pay-promote/01711000004/UnionAdmin")

    form_res = client.post(f"/api/v1/test-pay-create-form?union_id={union_id}&fee=100.00")
    form_id = form_res.json()["id"]

    app_res = client.post("/api/v1/applications", json={"form_id": form_id, "submitted_values": {}}, headers=citizen)
    app_id = app_res.json()["id"]

    pay_res = client.post("/api/v1/payments", json={
        "application_id": app_id,
        "method": "Nagad",
        "amount": 100.00,
        "transaction_id": "RJTEST10001"
    }, headers=citizen)
    assert pay_res.status_code == 201
    payment_id = pay_res.json()["id"]

    # Reject without a reason (schema-level validation)
    no_reason_res = client.patch(f"/api/v1/payments/{payment_id}/verify",
        json={"status": "Rejected"},
        headers=admin
    )
    assert no_reason_res.status_code == 422

    # Reject with reason too short (< 10 chars)
    short_reason_res = client.patch(f"/api/v1/payments/{payment_id}/verify",
        json={"status": "Rejected", "rejection_reason": "bad"},
        headers=admin
    )
    assert short_reason_res.status_code == 422

    # Reject with valid reason
    ok_res = client.patch(f"/api/v1/payments/{payment_id}/verify",
        json={"status": "REJECTED", "rejection_reason": "Amount received was incorrect. Please resubmit."},
        headers=admin
    )
    assert ok_res.status_code == 200
    assert ok_res.json()["status"] == "REJECTED"
    assert ok_res.json()["rejection_reason"] == "Amount received was incorrect. Please resubmit."

    final_apps = client.get("/api/v1/applications/my", headers=citizen)
    final_app = next(a for a in final_apps.json() if a["id"] == app_id)
    assert final_app["current_status"] == "Payment Rejected"


def test_payment_already_resolved_cannot_be_reverified():
    """Attempting to verify an already-resolved payment returns 400."""

    union_res = client.post("/api/v1/test-pay-create-union?name=SylhetUnion3")
    union_id = union_res.json()["id"]

    citizen = register_and_login("01711000005", union_id)
    admin = register_and_login("01711000006", union_id)
    client.post("/api/v1/test-pay-promote/01711000006/UnionAdmin")

    form_res = client.post(f"/api/v1/test-pay-create-form?union_id={union_id}&fee=50.00")
    form_id = form_res.json()["id"]

    app_res = client.post("/api/v1/applications", json={"form_id": form_id, "submitted_values": {}}, headers=citizen)
    app_id = app_res.json()["id"]

    pay_res = client.post("/api/v1/payments", json={
        "application_id": app_id,
        "method": "bKash",
        "amount": 50.00,
        "transaction_id": "SYL50TX0001"
    }, headers=citizen)
    payment_id = pay_res.json()["id"]

    # Verify once
    client.patch(f"/api/v1/payments/{payment_id}/verify", json={"status": "VERIFIED"}, headers=admin)

    # Attempt second verification → must fail
    double_verify_res = client.patch(f"/api/v1/payments/{payment_id}/verify",
        json={"status": "VERIFIED"},
        headers=admin
    )
    assert double_verify_res.status_code == 400
    assert "PAYMENT_ALREADY_RESOLVED" in double_verify_res.json().get("code", "")


def test_wrong_citizen_cannot_submit_payment():
    """A citizen cannot submit payment for another citizen's application."""

    union_res = client.post("/api/v1/test-pay-create-union?name=KhulnaUnion4")
    union_id = union_res.json()["id"]

    citizen_a = register_and_login("01711000007", union_id)
    citizen_b = register_and_login("01711000008", union_id)

    form_res = client.post(f"/api/v1/test-pay-create-form?union_id={union_id}&fee=60.00")
    form_id = form_res.json()["id"]

    app_res = client.post("/api/v1/applications", json={"form_id": form_id, "submitted_values": {}}, headers=citizen_a)
    app_id = app_res.json()["id"]

    # citizen_b tries to pay for citizen_a's application
    steal_res = client.post("/api/v1/payments", json={
        "application_id": app_id,
        "method": "bKash",
        "amount": 60.00,
        "transaction_id": "STEAL123456"
    }, headers=citizen_b)
    assert steal_res.status_code == 403
    assert "APPLICATION_OWNERSHIP_DENIED" in steal_res.json().get("code", "")


def test_payment_screenshot_upload_security():
    """Verify that uploading screenshots is protected and validates file type/size."""
    union_res = client.post("/api/v1/test-pay-create-union?name=BarisalUnion5")
    union_id = union_res.json()["id"]
    citizen = register_and_login("01711000009", union_id)

    # 1. Successful upload path (valid image file)
    valid_file = ("screenshot.png", b"fake-png-image-data-here-mock-bytes", "image/png")
    upload_res = client.post(
        "/api/v1/payments/screenshot",
        files={"file": valid_file},
        headers=citizen
    )
    assert upload_res.status_code == 201
    assert "screenshot_url" in upload_res.json()
    assert "/api/static/payment_screenshots/pay_" in upload_res.json()["screenshot_url"]

    # 2. Invalid file type check (extension)
    invalid_ext_file = ("document.pdf", b"fake-pdf-data", "application/pdf")
    upload_res = client.post(
        "/api/v1/payments/screenshot",
        files={"file": invalid_ext_file},
        headers=citizen
    )
    assert upload_res.status_code == 400
    assert "INVALID_FILE_TYPE" in upload_res.json().get("code", "")

    # 3. Invalid content type header check
    invalid_mime_file = ("image.png", b"fake-data", "application/octet-stream")
    upload_res = client.post(
        "/api/v1/payments/screenshot",
        files={"file": invalid_mime_file},
        headers=citizen
    )
    assert upload_res.status_code == 400
    assert "INVALID_FILE_TYPE" in upload_res.json().get("code", "")

    # 4. Enforce file size limit (> 5MB)
    large_file_data = b"a" * (5 * 1024 * 1024 + 1)
    large_file = ("large_screenshot.jpg", large_file_data, "image/jpeg")
    upload_res = client.post(
        "/api/v1/payments/screenshot",
        files={"file": large_file},
        headers=citizen
    )
    assert upload_res.status_code == 400
    assert "FILE_TOO_LARGE" in upload_res.json().get("code", "")

    # 5. Unauthorized upload (no headers)
    upload_unauth = client.post(
        "/api/v1/payments/screenshot",
        files={"file": valid_file}
    )
    assert upload_unauth.status_code == 401


# ── Notification tests ─────────────────────────────────────────────────────────

def test_payment_submission_sends_notifications():
    """
    Submitting a payment should:
    - Send a receipt notification to the citizen.
    - Send an alert notification to every UnionAdmin/ServiceOfficer in the union.
    """
    from app.models.notification import UserNotification

    union_res = client.post("/api/v1/test-pay-create-union?name=NotifUnion1")
    union_id = union_res.json()["id"]

    citizen = register_and_login("01722100001", union_id)
    admin = register_and_login("01722100002", union_id)
    client.post("/api/v1/test-pay-promote/01722100002/UnionAdmin")

    form_res = client.post(f"/api/v1/test-pay-create-form?union_id={union_id}&fee=80.00")
    form_id = form_res.json()["id"]

    app_res = client.post("/api/v1/applications",
        json={"form_id": form_id, "submitted_values": {}}, headers=citizen)
    app_id = app_res.json()["id"]

    # Capture user IDs before submitting payment
    db_gen = app.dependency_overrides[get_db]()
    db = next(db_gen)
    try:
        citizen_user = db.query(User).filter(User.phone == "01722100001").first()
        admin_user   = db.query(User).filter(User.phone == "01722100002").first()
        citizen_id   = citizen_user.id
        admin_id     = admin_user.id
        # Clear any prior notifications
        db.query(UserNotification).filter(
            UserNotification.user_id.in_([citizen_id, admin_id])
        ).delete(synchronize_session=False)
        db.commit()
    finally:
        db_gen.close()

    pay_res = client.post("/api/v1/payments", json={
        "application_id": app_id,
        "method": "bKash",
        "amount": 80.00,
        "transaction_id": "NOTIF001TX"
    }, headers=citizen)
    assert pay_res.status_code == 201

    # Verify notifications via the same test DB session
    db_gen2 = app.dependency_overrides[get_db]()
    db2 = next(db_gen2)
    try:
        citizen_notifs = db2.query(UserNotification).filter(
            UserNotification.user_id == citizen_id
        ).all()
        admin_notifs = db2.query(UserNotification).filter(
            UserNotification.user_id == admin_id
        ).all()

        assert len(citizen_notifs) == 1, "Citizen should receive 1 receipt notification"
        assert "NOTIF001TX" in citizen_notifs[0].message_en
        assert citizen_notifs[0].redirect_url == "/my-portal"

        assert len(admin_notifs) == 1, "UnionAdmin should receive 1 pending-payment alert"
        assert admin_notifs[0].redirect_url == "/admin/payments"
    finally:
        db_gen2.close()


def test_payment_verification_sends_notifications():
    """
    Verifying a payment sends a 'verified' notice to the citizen.
    Rejecting a payment sends a 'rejected' notice with the reason.
    """
    from app.models.notification import UserNotification

    union_res = client.post("/api/v1/test-pay-create-union?name=NotifUnion2")
    union_id = union_res.json()["id"]

    citizen = register_and_login("01722200001", union_id)
    admin   = register_and_login("01722200002", union_id)
    client.post("/api/v1/test-pay-promote/01722200002/UnionAdmin")

    form_res = client.post(f"/api/v1/test-pay-create-form?union_id={union_id}&fee=60.00")
    form_id  = form_res.json()["id"]

    # ── Helper: get citizen_id ────────────────────────────────────────────────
    db_gen = app.dependency_overrides[get_db]()
    db = next(db_gen)
    try:
        citizen_user = db.query(User).filter(User.phone == "01722200001").first()
        citizen_id   = citizen_user.id
    finally:
        db_gen.close()

    # ── Part 1: VERIFIED notification ─────────────────────────────────────────
    app_res = client.post("/api/v1/applications",
        json={"form_id": form_id, "submitted_values": {}}, headers=citizen)
    app_id = app_res.json()["id"]

    pay_res = client.post("/api/v1/payments", json={
        "application_id": app_id,
        "method": "bKash",
        "amount": 60.00,
        "transaction_id": "VERIF001TX"
    }, headers=citizen)
    payment_id = pay_res.json()["id"]

    # Clear submission notifications so we only see the verification one
    db_gen2 = app.dependency_overrides[get_db]()
    db2 = next(db_gen2)
    try:
        db2.query(UserNotification).filter(
            UserNotification.user_id == citizen_id
        ).delete(synchronize_session=False)
        db2.commit()
    finally:
        db_gen2.close()

    verify_res = client.patch(f"/api/v1/payments/{payment_id}/verify",
        json={"status": "VERIFIED"}, headers=admin)
    assert verify_res.status_code == 200

    db_gen3 = app.dependency_overrides[get_db]()
    db3 = next(db_gen3)
    try:
        verified_notif = db3.query(UserNotification).filter(
            UserNotification.user_id == citizen_id
        ).first()
        assert verified_notif is not None, "Citizen should get a VERIFIED notification"
        assert "verified" in verified_notif.message_en.lower()
        assert verified_notif.redirect_url == "/my-portal"
    finally:
        db_gen3.close()

    # ── Part 2: REJECTED notification ─────────────────────────────────────────
    app_res2 = client.post("/api/v1/applications",
        json={"form_id": form_id, "submitted_values": {}}, headers=citizen)
    app_id2 = app_res2.json()["id"]

    pay_res2 = client.post("/api/v1/payments", json={
        "application_id": app_id2,
        "method": "Nagad",
        "amount": 60.00,
        "transaction_id": "REJCT001TX"
    }, headers=citizen)
    payment_id2 = pay_res2.json()["id"]

    db_gen4 = app.dependency_overrides[get_db]()
    db4 = next(db_gen4)
    try:
        db4.query(UserNotification).filter(
            UserNotification.user_id == citizen_id
        ).delete(synchronize_session=False)
        db4.commit()
    finally:
        db_gen4.close()

    reject_res = client.patch(f"/api/v1/payments/{payment_id2}/verify",
        json={
            "status": "REJECTED",
            "rejection_reason": "Amount received was incorrect. Please resubmit."
        },
        headers=admin
    )
    assert reject_res.status_code == 200

    db_gen5 = app.dependency_overrides[get_db]()
    db5 = next(db_gen5)
    try:
        rejected_notif = db5.query(UserNotification).filter(
            UserNotification.user_id == citizen_id
        ).first()
        assert rejected_notif is not None, "Citizen should get a REJECTED notification"
        assert "rejected" in rejected_notif.message_en.lower()
        assert "Amount received was incorrect" in rejected_notif.message_en
        assert rejected_notif.redirect_url == "/my-portal"
    finally:
        db_gen5.close()

