"""Facade-backed helpers for premium, service-aware HTML certificates."""

from __future__ import annotations

from sqlalchemy.orm import Session

from app.models.application import ServiceApplication
from app.models.certificate import Certificate
from app.models.user import User
from app.patterns.certificate_facade import certificate_facade


def safe_format(template: str, context: dict[str, str]) -> str:
    return certificate_facade.safe_format(template, context)


def certificate_qr_png(token: str) -> bytes:
    return certificate_facade.certificate_qr_png(token)


def certificate_verify_url(token: str) -> str:
    return certificate_facade.certificate_verify_url(token)


def render_certificate_html(db: Session, application: ServiceApplication, certificate: Certificate) -> str:
    return certificate_facade.render_certificate_html(db, application, certificate)


def render_certificate_pdf(db: Session, application: ServiceApplication, certificate: Certificate) -> bytes:
    return certificate_facade.render_certificate_pdf(db, application, certificate)


def generate_certificate_and_qr(db: Session, application: ServiceApplication, issued_by: User) -> Certificate:
    return certificate_facade.issue_certificate(db, application, issued_by)
