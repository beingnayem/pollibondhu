import uuid
from typing import Any
from fastapi import APIRouter, Depends, Query, status
from fastapi.responses import Response
from sqlalchemy.orm import Session

from app.api import deps
from app.db.session import get_db
from app.models.user import User
from app.models.union import Union
from app.models.application import ServiceApplication
from app.models.certificate import Certificate
from app.core.permissions import Role
from app.core.exceptions import PermissionDeniedError
from app.core.errors import ObjectNotFoundError
from app.schemas.certificate import CertificateVerifyResponse, CertificateResponse
from app.utils.certificate import certificate_qr_png, render_certificate_pdf

router = APIRouter()


@router.get("/{certificate_id}/qr", response_class=Response)
def certificate_qr_preview(
    certificate_id: uuid.UUID,
    db: Session = Depends(get_db),
) -> Response:
    """Generate the certificate QR image on demand without storing it on disk."""
    certificate = db.query(Certificate).filter(Certificate.id == certificate_id, Certificate.is_active.is_(True)).first()
    if not certificate:
        raise ObjectNotFoundError(message="Certificate QR code is not available.")
    return Response(content=certificate_qr_png(certificate.verification_token), media_type="image/png")

@router.get("/verify", response_model=CertificateVerifyResponse)
def verify_certificate(
    token: str = Query(..., description="Verification token of the certificate"),
    db: Session = Depends(get_db)
) -> Any:
    """
    Publicly verify a certificate using its unique verification token.
    Strips out sensitive citizen information to protect privacy.
    """
    certificate = db.query(Certificate).filter(Certificate.verification_token == token).first()
    if not certificate or not certificate.is_active:
        raise ObjectNotFoundError(message="Invalid or inactive certificate token.")

    application = certificate.application
    service_form = application.form
    
    # Retrieve union metadata (singleton pattern)
    union = db.query(Union).first()
    union_name_en = union.name_en if union else "Furfuri Nagar Union Parishad"
    union_name_bn = union.name_bn if union else "ফুরফুরি নগর ইউনিয়ন পরিষদ"

    citizen_profile = application.citizen.profile
    recipient_name_en = citizen_profile.full_name_en if citizen_profile else application.citizen.phone
    recipient_name_bn = citizen_profile.full_name_bn if citizen_profile else "নাগরিক"

    return CertificateVerifyResponse(
        certificate_number=certificate.certificate_number,
        service_title_en=service_form.title_en,
        service_title_bn=service_form.title_bn,
        recipient_name_en=recipient_name_en,
        recipient_name_bn=recipient_name_bn,
        issued_at=certificate.issued_at,
        union_name_en=union_name_en,
        union_name_bn=union_name_bn,
        is_active=certificate.is_active
    )

@router.get("/download/{application_id}")
def download_certificate(
    application_id: uuid.UUID,
    db: Session = Depends(get_db),
    current_user: User = Depends(deps.get_current_active_user)
) -> Any:
    """
    Download a PDF certificate for a completed service application.
    Restricted to the applicant citizen or admin/officer staff.
    """
    application = db.query(ServiceApplication).filter(ServiceApplication.id == application_id).first()
    if not application:
        raise ObjectNotFoundError(message="Target service application not found.")

    # Access control: applicant or administrative staff
    is_applicant = (application.citizen_id == current_user.id)
    is_staff = (current_user.role in [Role.SUPER_ADMIN, Role.UNION_ADMIN] or current_user.role == Role.SERVICE_OFFICER)

    if not is_applicant and not is_staff:
        raise PermissionDeniedError(message="You do not have permission to download this certificate.")

    if application.current_status != "Issued" or not application.certificate:
        raise ObjectNotFoundError(message="Certificate has not been issued for this application.")

    certificate = application.certificate
    pdf_document = render_certificate_pdf(db, application, certificate)
    return Response(
        content=pdf_document,
        media_type="application/pdf",
        headers={"Content-Disposition": f'attachment; filename="{certificate.certificate_number}.pdf"'},
    )
