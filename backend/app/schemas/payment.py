import re
import uuid
from datetime import datetime
from decimal import Decimal
from pydantic import BaseModel, Field, ConfigDict, field_validator, model_validator
from typing import Literal, Any

# Whitelisted MFS methods
ALLOWED_METHODS = {"bKash", "Nagad", "Rocket", "DBBL Nexus", "UCash"}

# TxID: 6–20 alphanumeric characters (uppercase enforced)
TXID_PATTERN = re.compile(r"^[A-Z0-9]{6,20}$")


class CitizenCompactProfile(BaseModel):
    full_name_en: str
    full_name_bn: str
    nid: str | None = None


class CitizenCompactResponse(BaseModel):
    id: uuid.UUID
    phone: str
    profile: CitizenCompactProfile | None = None


class ServiceApplicationCompactResponse(BaseModel):
    id: uuid.UUID
    tracking_id: str | None
    current_status: str
    schema_snapshot: dict[str, Any]
    citizen: CitizenCompactResponse


class PaymentCreate(BaseModel):
    application_id: uuid.UUID = Field(
        ...,
        description="Target application UUID"
    )
    method: str = Field(
        ...,
        max_length=50,
        description=f"MFS method — one of: {', '.join(sorted(ALLOWED_METHODS))}"
    )
    amount: Decimal = Field(
        ...,
        gt=Decimal("0"),
        description="Payment amount in BDT (must match application fee)"
    )
    transaction_id: str = Field(
        ...,
        min_length=6,
        max_length=20,
        description="Alphanumeric MFS transaction ID (TxID), 6–20 chars"
    )
    screenshot_url: str | None = Field(
        None,
        max_length=500,
        description="Optional URL to the uploaded payment screenshot"
    )

    @field_validator("method")
    @classmethod
    def validate_method(cls, v: str) -> str:
        if v not in ALLOWED_METHODS:
            raise ValueError(
                f"Invalid payment method '{v}'. Allowed: {', '.join(sorted(ALLOWED_METHODS))}"
            )
        return v

    @field_validator("transaction_id")
    @classmethod
    def validate_txid_format(cls, v: str) -> str:
        normalised = v.strip().upper()
        if not TXID_PATTERN.match(normalised):
            raise ValueError(
                "Transaction ID must be 6–20 alphanumeric characters (letters and digits only). "
                "Special characters, spaces, and symbols are not allowed."
            )
        return normalised

    @field_validator("amount")
    @classmethod
    def validate_amount_precision(cls, v: Decimal) -> Decimal:
        # Maximum 2 decimal places, no negative, no zero
        if v.as_tuple().exponent < -2:
            raise ValueError("Amount must not have more than 2 decimal places.")
        return v


class PaymentVerificationRequest(BaseModel):
    status: Literal["Verified", "Rejected", "VERIFIED", "REJECTED"] = Field(
        ...,
        description="Decision on the payment review"
    )
    rejection_reason: str | None = Field(
        None,
        min_length=10,
        max_length=500,
        description="Required if status is 'Rejected'. Minimum 10 characters."
    )

    @model_validator(mode="after")
    def require_rejection_reason_when_rejected(self) -> "PaymentVerificationRequest":
        norm_status = self.status.upper()
        if norm_status == "REJECTED" and not self.rejection_reason:
            raise ValueError(
                "A rejection reason is required when rejecting a payment. "
                "Please describe why the transaction is invalid (minimum 10 characters)."
            )
        self.status = norm_status
        return self


class PaymentResponse(BaseModel):
    model_config = ConfigDict(from_attributes=True)

    id: uuid.UUID
    application_id: uuid.UUID
    method: str
    amount: float
    transaction_id: str
    screenshot_url: str | None
    status: str
    submitted_at: datetime
    verified_at: datetime | None
    verified_by: uuid.UUID | None
    rejection_reason: str | None
    application: ServiceApplicationCompactResponse | None = None
