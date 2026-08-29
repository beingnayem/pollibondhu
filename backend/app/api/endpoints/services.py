import uuid
from typing import Any
from fastapi import APIRouter, Depends, status, Query
from sqlalchemy.orm import Session

from app.api import deps
from app.db.session import get_db
from app.models.user import User
from app.models.service import ServiceForm, ServiceField, ServiceDocumentRequirement, ServiceWorkflowStep
from app.core.permissions import Role
from app.core.exceptions import PermissionDeniedError, ValidationError
from app.core.errors import ObjectNotFoundError
from app.schemas.service import ServiceFormCreate, ServiceFormResponse
from app.services.audit import record_audit

router = APIRouter()


def _normalise_certificate_template(template: dict | None) -> dict | None:
    """Keep legacy/incomplete templates from breaking the public directory."""
    if not template:
        return None
    return {
        "title_en": template.get("title_en") or template.get("title") or "Official Service Certificate",
        "title_bn": template.get("title_bn") or "প্রাতিষ্ঠানিক সনদ",
        "template_text_en": template.get("template_text_en") or "This certifies that {applicant_name_en} has received the approved service.",
        "template_text_bn": template.get("template_text_bn") or "এই মর্মে প্রত্যয়ন করা যাচ্ছে যে, {applicant_name_bn}-এর আবেদন অনুমোদিত হয়েছে।",
        "footer_text_en": template.get("footer_text_en"),
        "footer_text_bn": template.get("footer_text_bn"),
        "chairman_name": template.get("chairman_name"),
        "co_chairman_name": template.get("co_chairman_name"),
    }


def _service_response(service: ServiceForm) -> ServiceFormResponse:
    return ServiceFormResponse.model_validate({
        "id": service.id,
        "title_en": service.title_en,
        "title_bn": service.title_bn,
        "fee_amount": service.fee_amount,
        "processing_time": service.processing_time,
        "schema_definition": service.schema_definition,
        "is_active": service.is_active,
        "created_at": service.created_at,
        "fields": service.fields,
        "document_requirements": service.document_requirements,
        "workflow_steps": service.workflow_steps,
        "certificate_template": _normalise_certificate_template(service.certificate_template),
    })


@router.post("", response_model=ServiceFormResponse, status_code=status.HTTP_201_CREATED)
def create_service_schema(
    payload: ServiceFormCreate,
    db: Session = Depends(get_db),
    current_user: User = Depends(deps.get_current_active_user)
) -> Any:
    """
    Creates a new service form schema template inside the admin's Union.
    Restricted to Union Admins and Super Admins.
    """
    # Enforce RBAC
    if current_user.role not in [Role.SUPER_ADMIN, Role.UNION_ADMIN]:
        raise PermissionDeniedError(message="Administrative permissions required to create service templates.")

    service_form = ServiceForm(
        title_en=payload.title_en,
        title_bn=payload.title_bn,
        fee_amount=payload.fee_amount,
        processing_time=payload.processing_time,
        schema_definition=payload.schema_definition,
        is_active=payload.is_active,
        certificate_template=payload.certificate_template.model_dump() if payload.certificate_template else None
    )
    db.add(service_form)
    db.flush()  # Generate service_form.id for child entities references

    # Create associated fields
    for field_data in payload.fields:
        field_model = ServiceField(
            form_id=service_form.id,
            name=field_data.name,
            label_en=field_data.label_en,
            label_bn=field_data.label_bn,
            field_type=field_data.field_type,
            is_required=field_data.is_required,
            options=field_data.options,
            placeholder_en=field_data.placeholder_en,
            placeholder_bn=field_data.placeholder_bn,
            order=field_data.order
        )
        db.add(field_model)

    # Create associated document requirements
    for req_data in payload.document_requirements:
        req_model = ServiceDocumentRequirement(
            form_id=service_form.id,
            name_en=req_data.name_en,
            name_bn=req_data.name_bn,
            is_mandatory=req_data.is_mandatory,
            description_en=req_data.description_en,
            description_bn=req_data.description_bn
        )
        db.add(req_model)

    # Create associated workflow steps
    for step_data in payload.workflow_steps:
        step_model = ServiceWorkflowStep(
            form_id=service_form.id,
            step_number=step_data.step_number,
            name_en=step_data.name_en,
            name_bn=step_data.name_bn,
            responsible_role=step_data.responsible_role,
            description_en=step_data.description_en,
            description_bn=step_data.description_bn
        )
        db.add(step_model)

    record_audit(db, current_user, "SERVICE_CREATED", "ServiceForm", service_form.id, {"title_en": service_form.title_en, "is_active": service_form.is_active})
    db.commit()
    db.refresh(service_form)
    return _service_response(service_form)


@router.get("", response_model=list[ServiceFormResponse])
def get_active_services(
    db: Session = Depends(get_db),
    current_user: User | None = Depends(deps.get_current_user_optional)
) -> Any:
    """
    Retrieves the list of active service forms (citizen-facing).
    """
    services = db.query(ServiceForm).filter(
        ServiceForm.is_active == True
    ).order_by(ServiceForm.created_at.desc()).all()

    return [_service_response(service) for service in services]


@router.get("/all", response_model=list[ServiceFormResponse])
def get_all_services_admin(
    db: Session = Depends(get_db),
    current_user: User = Depends(deps.get_current_active_user)
) -> Any:
    """
    Retrieves ALL service forms including inactive ones.
    Restricted to Union Admins and Super Admins.
    """
    if current_user.role not in [Role.SUPER_ADMIN, Role.UNION_ADMIN]:
        raise PermissionDeniedError(message="Administrative permissions required.")

    return [_service_response(service) for service in db.query(ServiceForm).order_by(ServiceForm.created_at.desc()).all()]


@router.get("/{service_id}", response_model=ServiceFormResponse)
def get_service(
    service_id: uuid.UUID,
    db: Session = Depends(get_db),
    current_user: User = Depends(deps.get_current_active_user)
) -> Any:
    """
    Retrieves a single service form by ID.
    Restricted to Union Admins and Super Admins.
    """
    if current_user.role not in [Role.SUPER_ADMIN, Role.UNION_ADMIN]:
        raise PermissionDeniedError(message="Administrative permissions required.")

    service = db.query(ServiceForm).filter(ServiceForm.id == service_id).first()
    if not service:
        raise ObjectNotFoundError(message="Service not found.")
    return _service_response(service)


@router.put("/{service_id}", response_model=ServiceFormResponse)
def update_service(
    service_id: uuid.UUID,
    payload: ServiceFormCreate,
    db: Session = Depends(get_db),
    current_user: User = Depends(deps.get_current_active_user)
) -> Any:
    """
    Updates an existing service form's metadata, certificate template, and active status.
    Fields and workflow steps are replaced entirely.
    Restricted to Union Admins and Super Admins.
    """
    if current_user.role not in [Role.SUPER_ADMIN, Role.UNION_ADMIN]:
        raise PermissionDeniedError(message="Administrative permissions required.")

    service = db.query(ServiceForm).filter(ServiceForm.id == service_id).first()
    if not service:
        raise ObjectNotFoundError(message="Service not found.")

    # Update core metadata
    service.title_en = payload.title_en
    service.title_bn = payload.title_bn
    service.fee_amount = payload.fee_amount
    service.processing_time = payload.processing_time
    service.schema_definition = payload.schema_definition
    service.is_active = payload.is_active
    service.certificate_template = payload.certificate_template.model_dump() if payload.certificate_template else None

    # Replace fields (delete existing, insert new)
    for field in service.fields:
        db.delete(field)
    db.flush()
    for field_data in payload.fields:
        db.add(ServiceField(
            form_id=service.id,
            name=field_data.name,
            label_en=field_data.label_en,
            label_bn=field_data.label_bn,
            field_type=field_data.field_type,
            is_required=field_data.is_required,
            options=field_data.options,
            placeholder_en=field_data.placeholder_en,
            placeholder_bn=field_data.placeholder_bn,
            order=field_data.order
        ))

    # Replace document requirements
    for req in service.document_requirements:
        db.delete(req)
    db.flush()
    for req_data in payload.document_requirements:
        db.add(ServiceDocumentRequirement(
            form_id=service.id,
            name_en=req_data.name_en,
            name_bn=req_data.name_bn,
            is_mandatory=req_data.is_mandatory,
            description_en=req_data.description_en,
            description_bn=req_data.description_bn
        ))

    # Replace workflow steps
    for step in service.workflow_steps:
        db.delete(step)
    db.flush()
    for step_data in payload.workflow_steps:
        db.add(ServiceWorkflowStep(
            form_id=service.id,
            step_number=step_data.step_number,
            name_en=step_data.name_en,
            name_bn=step_data.name_bn,
            responsible_role=step_data.responsible_role,
            description_en=step_data.description_en,
            description_bn=step_data.description_bn
        ))

    record_audit(db, current_user, "SERVICE_UPDATED", "ServiceForm", service.id, {"title_en": service.title_en, "is_active": service.is_active})
    db.commit()
    db.refresh(service)
    return _service_response(service)


@router.patch("/{service_id}/toggle-active", response_model=ServiceFormResponse)
def toggle_service_active(
    service_id: uuid.UUID,
    db: Session = Depends(get_db),
    current_user: User = Depends(deps.get_current_active_user)
) -> Any:
    """
    Toggles a service form's active/inactive status.
    Restricted to Union Admins and Super Admins.
    """
    if current_user.role not in [Role.SUPER_ADMIN, Role.UNION_ADMIN]:
        raise PermissionDeniedError(message="Administrative permissions required.")

    service = db.query(ServiceForm).filter(ServiceForm.id == service_id).first()
    if not service:
        raise ObjectNotFoundError(message="Service not found.")

    service.is_active = not service.is_active
    record_audit(db, current_user, "SERVICE_STATUS_TOGGLED", "ServiceForm", service.id, {"is_active": service.is_active})
    db.commit()
    db.refresh(service)
    return _service_response(service)
