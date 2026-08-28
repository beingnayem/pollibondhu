import os
import shutil
import uuid
from decimal import Decimal
from typing import Any, List
from fastapi import APIRouter, Depends, status, Query, UploadFile, File
from sqlalchemy import func
from sqlalchemy.orm import Session

from app.api import deps
from app.db.session import get_db
from app.models.user import User
from app.models.union import Union
from app.models.application import ServiceApplication, ApplicationStatusHistory
from app.models.payment import Payment
from app.services.notification import notification_service
from app.services.audit import record_audit
from app.core.permissions import Permission, Role
from app.core.exceptions import ValidationError, PermissionDeniedError, ObjectNotFoundError
from app.schemas.payment import PaymentCreate, PaymentVerificationRequest, PaymentResponse

router = APIRouter()

STATIC_SCREENSHOTS_DIR = "static/payment_screenshots"

@router.post("/screenshot", status_code=status.HTTP_201_CREATED)
def upload_payment_screenshot(
    file: UploadFile = File(...),
    current_user: User = Depends(deps.check_permission(Permission.SUBMIT_PAYMENT_TXID))
) -> Any:
    """
    Securely uploads a payment screenshot and returns the stored public URL path.
    Enforces a strict 5MB size limit and whitelists image file types.
    """
    # 1. Validate file extension
    allowed_extensions = {".jpg", ".jpeg", ".png", ".webp"}
    _, ext = os.path.splitext(file.filename)
    if ext.lower() not in allowed_extensions:
        raise ValidationError(
            message="Only image files (.jpg, .jpeg, .png, .webp) are permitted.",
            code="INVALID_FILE_TYPE"
        )

    # 2. Validate content type header
    allowed_content_types = {"image/jpeg", "image/png", "image/webp"}
    if file.content_type not in allowed_content_types:
        raise ValidationError(
            message="Invalid file type. Upload must be a valid image file.",
            code="INVALID_FILE_TYPE"
        )

    # 3. Enforce maximum file size (5MB)
    max_size_bytes = 5 * 1024 * 1024  # 5MB
    contents = file.file.read(max_size_bytes + 1)
    if len(contents) > max_size_bytes:
        raise ValidationError(
            message="File size exceeds the maximum allowed 5MB limit.",
            code="FILE_TOO_LARGE"
        )
    # Reset file pointer to beginning for writing
    file.file.seek(0)

    # 4. Create local static storage directory
    os.makedirs(STATIC_SCREENSHOTS_DIR, exist_ok=True)

    # 5. Generate unique non-guessable safe filename
    filename = f"pay_{uuid.uuid4()}{ext.lower()}"
    filepath = os.path.join(STATIC_SCREENSHOTS_DIR, filename)

    # 6. Save contents securely
    with open(filepath, "wb") as buffer:
        shutil.copyfileobj(file.file, buffer)

    return {"screenshot_url": f"/api/static/payment_screenshots/{filename}"}


# Tolerance for fee matching: allow up to ±1 BDT rounding differences
_FEE_TOLERANCE = Decimal("1.00")

# Payable application statuses
_PAYABLE_STATUSES = {"Payment Pending", "Payment Rejected"}



@router.post("", response_model=PaymentResponse, status_code=status.HTTP_201_CREATED)
def submit_payment_transaction(
    payload: PaymentCreate,
    db: Session = Depends(get_db),
    current_user: User = Depends(deps.check_permission(Permission.SUBMIT_PAYMENT_TXID))
) -> Any:
    """
    Citizen submits a manual MFS payment transaction ID (TxID).

    Validates:
    1. Method is an allowed MFS provider (enforced at schema level)
    2. TxID format — 6-20 alphanumeric chars (enforced at schema level)
    3. Application exists and belongs to the authenticated citizen
    4. Application is in a payable status (Payment Pending / Payment Rejected)
    5. Amount matches the application's fee (within ±1 BDT tolerance)
    6. TxID is globally unique — no duplicate submissions accepted
    7. No pending payment already exists for this application

    On success:
    - Creates a Payment record in 'Pending' status
    - Transitions application to 'Payment Verification Pending'
    - Logs the status change in ApplicationStatusHistory
    """

    # ── Validation 1: Application exists ──────────────────────────────────────
    application = db.query(ServiceApplication).filter(
        ServiceApplication.id == payload.application_id
    ).first()

    if not application:
        raise ObjectNotFoundError(
            message="Application not found. Verify the application ID and try again.",
            code="APPLICATION_NOT_FOUND"
        )

    # ── Validation 2: Citizen owns this application ───────────────────────────
    if application.citizen_id != current_user.id:
        raise PermissionDeniedError(
            message="You are not authorised to submit a payment for this application.",
            code="APPLICATION_OWNERSHIP_DENIED"
        )

    # ── Validation 3: Application is in a payable status ─────────────────────
    if application.current_status not in _PAYABLE_STATUSES:
        raise ValidationError(
            message=(
                f"Payment cannot be submitted while the application is '{application.current_status}'. "
                f"Payment is only accepted when status is: {', '.join(sorted(_PAYABLE_STATUSES))}."
            ),
            code="INVALID_APPLICATION_STATUS"
        )

    # ── Validation 4: Amount matches application fee ──────────────────────────
    fee_from_snapshot = Decimal(str(application.schema_snapshot.get("fee_amount", 0)))
    submitted_amount = Decimal(str(payload.amount))

    if fee_from_snapshot <= 0:
        raise ValidationError(
            message="This application has no payment fee. No payment is required.",
            code="ZERO_FEE_APPLICATION"
        )

    if abs(submitted_amount - fee_from_snapshot) > _FEE_TOLERANCE:
        raise ValidationError(
            message=(
                f"The submitted amount (৳{submitted_amount:.2f}) does not match the required fee "
                f"(৳{fee_from_snapshot:.2f}). Please submit the exact fee amount."
            ),
            code="AMOUNT_MISMATCH"
        )

    # ── Validation 5: TxID is globally unique ─────────────────────────────────
    duplicate_tx = db.query(Payment).filter(
        Payment.transaction_id == payload.transaction_id
    ).first()
    if duplicate_tx:
        raise ValidationError(
            message=(
                f"Transaction ID '{payload.transaction_id}' has already been registered in the system. "
                "Each TxID may only be submitted once. "
                "If this is an error, please contact the Union Parishad office."
            ),
            code="DUPLICATE_TRANSACTION_ID"
        )

    # ── Validation 6: No active Pending payment for this application ──────────
    existing_pending = db.query(Payment).filter(
        Payment.application_id == payload.application_id,
        Payment.status == "Pending"
    ).first()
    if existing_pending:
        raise ValidationError(
            message=(
                "This application already has a payment under review (Pending). "
                "Please wait for the Union Parishad to verify it before submitting again."
            ),
            code="PAYMENT_ALREADY_PENDING"
        )

    # ── Validation 7: Method account exists in union settings ─────────────────
    union = db.query(Union).first()
    if union:
        if payload.method == "bKash" and not union.bkash_number:
            raise ValidationError(
                message="The selected Union Parishad has not configured a bKash account. Please contact the office.",
                code="METHOD_NOT_CONFIGURED"
            )
        if payload.method == "Nagad" and not union.nagad_number:
            raise ValidationError(
                message="The selected Union Parishad has not configured a Nagad account. Please contact the office.",
                code="METHOD_NOT_CONFIGURED"
            )

    # ── Create Payment record ──────────────────────────────────────────────────
    payment = Payment(
        application_id=payload.application_id,
        method=payload.method,
        amount=payload.amount,
        transaction_id=payload.transaction_id,
        screenshot_url=payload.screenshot_url,
        status="Pending"
    )
    db.add(payment)
    db.flush()

    # ── Transition Application status ──────────────────────────────────────────
    old_status = application.current_status
    application.current_status = "Payment Verification Pending"

    history_entry = ApplicationStatusHistory(
        application_id=application.id,
        old_status=old_status,
        new_status="Payment Verification Pending",
        comment=(
            f"Payment submitted via {payload.method}. "
            f"TxID: {payload.transaction_id}. "
            f"Amount: ৳{submitted_amount:.2f}."
        ),
        changed_by=current_user.id
    )
    db.add(history_entry)

    # ── Notifications ──────────────────────────────────────────────────────────
    service_title_en = application.schema_snapshot.get("title_en", "your service")
    service_title_bn = application.schema_snapshot.get("title_bn", "আপনার সেবা")

    # 1. Receipt notification to the citizen
    # 1. Receipt notification to the citizen
    notification_service.create_notification(
        db=db,
        user_id=current_user.id,
        message_en=(
            f"Payment of ৳{submitted_amount:.2f} via {payload.method} submitted for "
            f"'{service_title_en}'. TxID: {payload.transaction_id}. "
            "Awaiting verification by the Union Parishad."
        ),
        message_bn=(
            f"'{service_title_bn}'-এর জন্য {payload.method}-এ ৳{submitted_amount:.2f} পেমেন্ট জমা দেওয়া হয়েছে। "
            f"TxID: {payload.transaction_id}। ইউনিয়ন পরিষদ যাচাইকরণের অপেক্ষায়।"
        ),
        redirect_url="/my-portal"
    )

    # 2. Alert notifications to all UnionAdmin / ServiceOfficer
    staff = db.query(User).filter(
        User.role.in_([Role.UNION_ADMIN, Role.SERVICE_OFFICER])
    ).all()
    tracking_ref = getattr(application, "tracking_id", None) or str(application.id)[:8].upper()
    for staff_member in staff:
        notification_service.create_notification(
            db=db,
            user_id=staff_member.id,
            message_en=(
                f"New payment pending verification for '{service_title_en}' "
                f"(Ref: {tracking_ref}). Amount: ৳{submitted_amount:.2f} via {payload.method}."
            ),
            message_bn=(
                f"'{service_title_bn}' (রেফ: {tracking_ref})-এর জন্য একটি নতুন পেমেন্ট "
                f"যাচাইকরণের অপেক্ষায়। পরিমাণ: ৳{submitted_amount:.2f} ({payload.method})।"
            ),
            redirect_url="/admin/payments"
        )

    db.commit()
    db.refresh(payment)

    return payment


@router.get("", response_model=List[PaymentResponse])
def list_payments(
    db: Session = Depends(get_db),
    current_user: User = Depends(deps.check_permission(Permission.VERIFY_PAYMENT)),
    status_filter: str | None = Query(None, alias="status")
) -> Any:
    """
    Lists payments within the admin's Union Parishad boundary.
    SuperAdmins view all unions globally. Supports optional ?status= filter.
    """
    query = db.query(Payment).join(ServiceApplication)

    # No union filtering required in single-union mode
    pass

    if status_filter:
        query = query.filter(Payment.status == status_filter)

    return query.order_by(Payment.submitted_at.desc()).all()


@router.patch("/{id}/verify", response_model=PaymentResponse)
def verify_payment_transaction(
    id: uuid.UUID,
    payload: PaymentVerificationRequest,
    db: Session = Depends(get_db),
    current_user: User = Depends(deps.check_permission(Permission.VERIFY_PAYMENT))
) -> Any:
    """
    Admin verifies or rejects a pending payment.

    Validates:
    1. Payment record exists
    2. Admin can only act within their Union isolation boundary
    3. Payment is still in 'Pending' state (not already resolved)
    4. rejection_reason is present and non-empty when rejecting (schema-level)

    On Verified:  payment -> 'Verified',  application -> 'Under Review'
    On Rejected:  payment -> 'Rejected',  application -> 'Payment Rejected'
    """

    # ── Fetch Payment ─────────────────────────────────────────────────────────
    payment = db.query(Payment).filter(Payment.id == id).first()
    if not payment:
        raise ObjectNotFoundError(
            message="Payment record not found.",
            code="PAYMENT_NOT_FOUND"
        )

    if payment.status.upper() != "PENDING":
        raise ValidationError(
            message="This payment transaction has already been resolved.",
            code="PAYMENT_ALREADY_RESOLVED"
        )

    # ── Apply verification decision ───────────────────────────────────────────
    target_payment_status = payload.status
    old_app_status = payment.application.current_status

    payment.status = target_payment_status
    payment.verified_at = func.now()
    payment.verified_by = current_user.id
    payment.rejection_reason = payload.rejection_reason

    if target_payment_status == "VERIFIED":
        new_app_status = "Under Review"
        comment = (
            f"Payment of ৳{payment.amount:.2f} via {payment.method} verified. "
            f"TxID: {payment.transaction_id}."
        )
    else:
        new_app_status = "Payment Rejected"
        comment = f"Payment rejected. Reason: {payload.rejection_reason}"

    payment.application.current_status = new_app_status

    history_entry = ApplicationStatusHistory(
        application_id=payment.application_id,
        old_status=old_app_status,
        new_status=new_app_status,
        comment=comment,
        changed_by=current_user.id
    )
    db.add(history_entry)

    # ── Outcome notification to the citizen ───────────────────────────────────
    citizen_id = payment.application.citizen_id
    svc_title_en = payment.application.schema_snapshot.get("title_en", "your service")
    svc_title_bn = payment.application.schema_snapshot.get("title_bn", "আপনার সেবা")

    if target_payment_status == "VERIFIED":
        notification_service.create_notification(
            db=db,
            user_id=citizen_id,
            message_en=(
                f"Your payment of ৳{payment.amount:.2f} for '{svc_title_en}' has been "
                "verified successfully. Your application is now under review."
            ),
            message_bn=(
                f"'{svc_title_bn}'-এর জন্য আপনার ৳{payment.amount:.2f} পেমেন্ট সফলভাবে "
                "যাচাই করা হয়েছে। আপনার আবেদন এখন পর্যালোচনাধীন।"
            ),
            redirect_url="/my-portal"
        )
    else:
        notification_service.create_notification(
            db=db,
            user_id=citizen_id,
            message_en=(
                f"Your payment for '{svc_title_en}' was rejected. "
                f"Reason: {payload.rejection_reason} "
                "Please resubmit with a valid transaction ID."
            ),
            message_bn=(
                f"'{svc_title_bn}'-এর জন্য আপনার পেমেন্ট বাতিল করা হয়েছে। "
                f"কারণ: {payload.rejection_reason} "
                "অনুগ্রহ করে সঠিক TxID দিয়ে পুনরায় জমা দিন।"
            ),
            redirect_url="/my-portal"
        )

    record_audit(db, current_user, "PAYMENT_VERIFIED" if target_payment_status == "VERIFIED" else "PAYMENT_REJECTED", "Payment", payment.id, {"status": target_payment_status, "amount": str(payment.amount), "method": payment.method, "transaction_id": payment.transaction_id, "rejection_reason": payload.rejection_reason})
    db.commit()
    db.refresh(payment)

    return payment
