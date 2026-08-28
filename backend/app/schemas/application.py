import uuid
from datetime import datetime
from pydantic import BaseModel, Field, ConfigDict
from typing import Any, Literal
from app.schemas.certificate import CertificateResponse


ALL_STATUSES = Literal[
    "Submitted",
    "Payment Pending",
    "Payment Verification Pending",
    "Payment Rejected",
    "Under Review",
    "Awaiting Signature",
    "Approved",
    "Rejected",
    "Issued",
]

# Valid forward/backward transitions per status.
# Key = current status → Value = set of allowed next statuses.
ALLOWED_TRANSITIONS: dict[str, set[str]] = {
    "Submitted": {"Under Review", "Rejected"},
    "Payment Pending": {"Payment Verification Pending", "Rejected"},
    "Payment Verification Pending": {"Under Review", "Payment Rejected"},
    "Payment Rejected": {"Payment Pending", "Rejected"},
    "Under Review": {"Awaiting Signature", "Approved", "Rejected"},
    "Awaiting Signature": {"Approved", "Rejected"},
    "Approved": {"Issued", "Rejected"},
    "Rejected": set(),   # terminal state
    "Issued": set(),     # terminal state
}


class ServiceApplicationCreate(BaseModel):
    form_id: uuid.UUID = Field(..., description="Target service form template ID")
    submitted_values: dict[str, Any] = Field(..., description="Citizen dynamic form values mapping field names to answers")


class ApplicationStatusHistoryResponse(BaseModel):
    model_config = ConfigDict(from_attributes=True)

    id: uuid.UUID
    application_id: uuid.UUID
    old_status: str | None
    new_status: str
    comment: str | None
    changed_by: uuid.UUID
    changed_at: datetime


class StatusTransitionRequest(BaseModel):
    new_status: str = Field(..., description="Target status to transition to")
    comment: str | None = Field(None, max_length=1000, description="Optional staff comment explaining the transition")


class UserProfileCompact(BaseModel):
    full_name_en: str
    full_name_bn: str
    nid: str | None = None
    brn: str | None = None


class CitizenCompactResponse(BaseModel):
    id: uuid.UUID
    phone: str
    profile: UserProfileCompact | None = None


class ServiceApplicationResponse(BaseModel):
    model_config = ConfigDict(from_attributes=True)

    id: uuid.UUID
    tracking_id: str | None
    citizen_id: uuid.UUID
    citizen: CitizenCompactResponse
    form_id: uuid.UUID
    current_status: str
    submitted_values: dict[str, Any]
    schema_snapshot: dict[str, Any]
    assigned_officer_id: uuid.UUID | None
    created_at: datetime
    updated_at: datetime
    history: list[ApplicationStatusHistoryResponse] = []
    certificate: CertificateResponse | None = None
