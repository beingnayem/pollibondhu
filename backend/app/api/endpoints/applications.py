import uuid
import re
from typing import Any
from fastapi import APIRouter, Depends, status, Query
from sqlalchemy.orm import Session

from app.api import deps
from app.db.session import get_db
from app.models.user import User
from app.models.union import Union
from app.models.service import ServiceForm
from app.models.application import ServiceApplication, ApplicationStatusHistory
from app.services.audit import record_audit
from app.core.permissions import Role
from app.core.exceptions import ValidationError, PermissionDeniedError, ObjectNotFoundError
from app.schemas.application import (
    ServiceApplicationCreate,
    ServiceApplicationResponse,
    StatusTransitionRequest,
    ALLOWED_TRANSITIONS,
    ApplicationStatusHistoryResponse,
)
from app.utils.tracking import generate_unique_tracking_id


router = APIRouter()

# Regular expressions for validation
PHONE_REGEX = re.compile(r"^(?:\+88|88)?(01[3-9]\d{8})$")
NID_REGEX = re.compile(r"^\d{10}$|^\d{13}$|^\d{17}$")


@router.post("", response_model=ServiceApplicationResponse, status_code=status.HTTP_201_CREATED)
def create_service_application(
    payload: ServiceApplicationCreate,
    db: Session = Depends(get_db),
    current_user: User = Depends(deps.get_current_active_user)
) -> Any:
    """
    Submits a new citizen application for a service form.
    Validates form inputs dynamically against the active schema definition template.
    """
    # Fetch target service form template
    service_form = db.query(ServiceForm).filter(
        ServiceForm.id == payload.form_id,
        ServiceForm.is_active == True
    ).first()

    if not service_form:
        raise ObjectNotFoundError(message="Service form template not found or is currently inactive.")

    submitted = payload.submitted_values
    submitted_cleaned = {}
    
    # Dynamic field validations against fields configuration
    for field in service_form.fields:
        val = submitted.get(field.name)
        
        # Check mandatory/required fields
        if field.is_required:
            if val is None or str(val).strip() == "":
                raise ValidationError(message=f"Mandatory field '{field.label_en}' ({field.name}) is missing or empty.")

        # Check type validations
        if val is not None and str(val).strip() != "":
            if field.field_type == "phone":
                if not PHONE_REGEX.match(str(val)):
                    raise ValidationError(message=f"Field '{field.label_en}' must be a valid Bangladesh phone number.")
            
            elif field.field_type == "NID":
                if not NID_REGEX.match(str(val)):
                    raise ValidationError(message=f"Field '{field.label_en}' must be a valid National ID (10, 13, or 17 digits).")
            
            elif field.field_type == "number":
                try:
                    float(val)
                except ValueError:
                    raise ValidationError(message=f"Field '{field.label_en}' must be a valid numeric value.")
            
            elif field.field_type in ["select", "radio"]:
                if field.options and str(val) not in field.options:
                    raise ValidationError(message=f"Value '{val}' for field '{field.label_en}' is not a valid option.")
            
            elif field.field_type == "checkbox":
                items = val if isinstance(val, list) else [str(val)]
                if field.options:
                    for item in items:
                        if str(item) not in field.options:
                            raise ValidationError(message=f"Value '{item}' for field '{field.label_en}' is not a valid option.")

        if val is not None:
            submitted_cleaned[field.name] = val

    # Dynamic document requirements validation
    for doc in service_form.document_requirements:
        slug_name = re.sub(r'[^a-z0-9]+', '_', doc.name_en.lower())
        doc_key = f"attachment_{slug_name}"
        doc_val = submitted.get(doc_key)
        
        if doc.is_mandatory:
            if doc_val is None or str(doc_val).strip() == "":
                raise ValidationError(message=f"Mandatory document requirement '{doc.name_en}' is missing.")
        
        if doc_val is not None:
            submitted_cleaned[doc_key] = doc_val

    # Freeze schema snapshot including details, fields, document requirements, and workflow steps
    schema_snapshot = {
        "title_en": service_form.title_en,
        "title_bn": service_form.title_bn,
        "fee_amount": float(service_form.fee_amount),
        "processing_time": service_form.processing_time,
        "fields": [
            {
                "name": f.name,
                "label_en": f.label_en,
                "label_bn": f.label_bn,
                "field_type": f.field_type,
                "is_required": f.is_required,
                "options": f.options,
                "placeholder_en": f.placeholder_en,
                "placeholder_bn": f.placeholder_bn,
                "order": f.order
            } for f in service_form.fields
        ],
        "document_requirements": [
            {
                "name_en": d.name_en,
                "name_bn": d.name_bn,
                "is_mandatory": d.is_mandatory,
                "description_en": d.description_en,
                "description_bn": d.description_bn
            } for d in service_form.document_requirements
        ],
        "workflow_steps": [
            {
                "step_number": w.step_number,
                "name_en": w.name_en,
                "name_bn": w.name_bn,
                "responsible_role": w.responsible_role,
                "description_en": w.description_en,
                "description_bn": w.description_bn
            } for w in service_form.workflow_steps
        ]
    }

    # Determine initial state: Payment Pending if fee_amount > 0, otherwise Submitted
    initial_status = "Payment Pending" if service_form.fee_amount > 0 else "Submitted"

    # Generate unique collision-safe tracking ID from union name + service title
    union = db.query(Union).first()
    union_name = union.name_en if union else "Union"
    tracking_id = generate_unique_tracking_id(
        db=db,
        union_name=union_name,
        service_title=service_form.title_en
    )

    application = ServiceApplication(
        tracking_id=tracking_id,
        citizen_id=current_user.id,
        form_id=service_form.id,
        current_status=initial_status,
        submitted_values=submitted_cleaned,
        schema_snapshot=schema_snapshot
    )
    db.add(application)
    db.flush()

    # Log initial status change transition
    status_log = ApplicationStatusHistory(
        application_id=application.id,
        old_status=None,
        new_status=initial_status,
        comment="Citizen application submission logged successfully.",
        changed_by=current_user.id
    )
    db.add(status_log)

    from app.services.notification import notification_service
    notification_service.create_notification(
        db=db,
        user_id=current_user.id,
        message_en=f"Your application for '{service_form.title_en}' has been submitted (Status: {initial_status}).",
        message_bn=f"আপনার '{service_form.title_bn}' আবেদনটি দাখিল করা হয়েছে (অবস্থা: {initial_status})।",
        redirect_url="/my-portal"
    )

    record_audit(db, current_user, "APPLICATION_SUBMITTED", "ServiceApplication", application.id, {"status": initial_status, "form_id": str(service_form.id)})
    db.commit()
    db.refresh(application)

    return application


@router.get("/my", response_model=list[ServiceApplicationResponse])
def get_citizen_applications(
    db: Session = Depends(get_db),
    current_user: User = Depends(deps.get_current_active_user)
) -> Any:
    """
    Retrieves all service applications submitted by the logged-in citizen.
    """
    applications = db.query(ServiceApplication).filter(
        ServiceApplication.citizen_id == current_user.id
    ).order_by(ServiceApplication.created_at.desc()).all()

    return applications


@router.get("/{id}", response_model=ServiceApplicationResponse)
def get_application_details(
    id: uuid.UUID,
    db: Session = Depends(get_db),
    current_user: User = Depends(deps.get_current_active_user)
) -> Any:
    """
    Retrieves details of a specific service application.
    Enforces union isolation and role permissions.
    """
    application = db.query(ServiceApplication).filter(ServiceApplication.id == id).first()
    if not application:
        raise ObjectNotFoundError(message="Service application not found.")

    # Enforce access permissions:
    # 1. Citizens can only view their own applications
    # 2. Staff can only view applications (in single-union system, access is granted to all staff)
    if current_user.role == Role.CITIZEN:
        if application.citizen_id != current_user.id:
            raise PermissionDeniedError(message="You do not have permission to view this application.")

    return application


@router.get("", response_model=list[ServiceApplicationResponse])
def list_union_applications(
    db: Session = Depends(get_db),
    current_user: User = Depends(deps.get_current_active_user)
) -> Any:
    """
    Lists all service applications.
    Restricted to admin and service staff roles.
    """
    if current_user.role == Role.CITIZEN:
        raise PermissionDeniedError(message="Administrative permissions required to view the applications logs.")

    query = db.query(ServiceApplication)
    applications = query.order_by(ServiceApplication.created_at.desc()).all()
    return applications


# ---------------------------------------------------------------------------
# Status Transition — every change is immutably recorded in history
# ---------------------------------------------------------------------------

# Roles allowed to perform any status transition (admin-level authority)
ADMIN_ROLES = {Role.SUPER_ADMIN, Role.UNION_ADMIN}

# ServiceOfficers can only advance through operational review states (not approve/reject)
OFFICER_ALLOWED_TRANSITIONS: dict[str, set[str]] = {
    "Submitted": {"Under Review"},
    "Payment Verification Pending": {"Under Review"},
    "Under Review": {"Awaiting Signature"},
}


@router.patch("/{id}/status", response_model=ServiceApplicationResponse)
def transition_application_status(
    id: uuid.UUID,
    payload: StatusTransitionRequest,
    db: Session = Depends(get_db),
    current_user: User = Depends(deps.get_current_active_user)
) -> Any:
    """
    Transitions an application to a new status.

    - SuperAdmin / UnionAdmin: can move to any valid next status per the global transition map.
    - ServiceOfficer: restricted to their limited operational review transitions.
    - Citizens: forbidden.
    - Every accepted transition writes an immutable ApplicationStatusHistory row.
    """
    if current_user.role == Role.CITIZEN:
        raise PermissionDeniedError(message="Citizens are not permitted to change application status.")

    application = db.query(ServiceApplication).filter(ServiceApplication.id == id).first()
    if not application:
        raise ObjectNotFoundError(message="Application not found.")

    # No union isolation checks required in single-union mode

    current_status = application.current_status
    new_status = payload.new_status

    if current_status == new_status:
        raise ValidationError(message=f"Application is already in '{current_status}' status.")

    # Determine the transition map to validate against based on actor role
    if current_user.role in ADMIN_ROLES:
        allowed_next = ALLOWED_TRANSITIONS.get(current_status, set())
    elif current_user.role == Role.SERVICE_OFFICER:
        allowed_next = OFFICER_ALLOWED_TRANSITIONS.get(current_status, set())
    else:
        raise PermissionDeniedError(message="Your role does not have permission to change application status.")

    if new_status not in allowed_next:
        allowed_list = ", ".join(sorted(allowed_next)) if allowed_next else "none (terminal state)"
        raise ValidationError(
            message=f"Invalid status transition: '{current_status}' → '{new_status}'. "
                    f"Allowed transitions from '{current_status}': [{allowed_list}]."
        )

    # Perform the status update
    old_status = application.current_status
    application.current_status = new_status

    # Record immutable history entry — this is the single source of truth for audit trail
    history_entry = ApplicationStatusHistory(
        application_id=application.id,
        old_status=old_status,
        new_status=new_status,
        comment=payload.comment,
        changed_by=current_user.id,
    )
    db.add(history_entry)
    db.flush()

    # Trigger Certificate generation if the service form defines a certificate template
    if new_status == "Issued" and application.form.certificate_template:
        if not application.certificate:
            from app.utils.certificate import generate_certificate_pdf_and_qr
            generate_certificate_pdf_and_qr(db, application, current_user)

    if application.citizen_id:
        from app.services.notification import notification_service
        service_title_en = application.schema_snapshot.get("title_en", "your service")
        service_title_bn = application.schema_snapshot.get("title_bn", "আপনার সেবা")
        notification_service.create_notification(
            db=db,
            user_id=application.citizen_id,
            message_en=f"Your application for '{service_title_en}' has transitioned to '{new_status}'.",
            message_bn=f"'{service_title_bn}'-এর জন্য আপনার আবেদনটির অবস্থা পরিবর্তন হয়ে '{new_status}' হয়েছে।",
            redirect_url="/my-portal"
        )

    record_audit(db, current_user, "APPLICATION_STATUS_CHANGED", "ServiceApplication", application.id, {"old_status": old_status, "new_status": new_status, "comment": payload.comment})
    db.commit()
    db.refresh(application)

    return application


@router.get("/{id}/history", response_model=list[ApplicationStatusHistoryResponse])
def get_application_history(
    id: uuid.UUID,
    db: Session = Depends(get_db),
    current_user: User = Depends(deps.get_current_active_user)
) -> Any:
    """
    Returns the full ordered status history for an application.
    Citizens can only view their own application's history.
    """
    application = db.query(ServiceApplication).filter(ServiceApplication.id == id).first()
    if not application:
        raise ObjectNotFoundError(message="Application not found.")

    if current_user.role == Role.CITIZEN:
        if application.citizen_id != current_user.id:
            raise PermissionDeniedError(message="You do not have permission to view this history.")
    else:
        # No union isolation checks required in single-union mode
        pass

    history = (
        db.query(ApplicationStatusHistory)
        .filter(ApplicationStatusHistory.application_id == id)
        .order_by(ApplicationStatusHistory.changed_at.asc())
        .all()
    )
    return history

