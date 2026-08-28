import uuid
from datetime import datetime
from pydantic import BaseModel, ConfigDict, Field

class CertificateTemplateSchema(BaseModel):
    title_en: str = Field(..., min_length=1, max_length=150, description="Certificate Title in English")
    title_bn: str = Field(..., min_length=1, max_length=150, description="Certificate Title in Bangla")
    template_text_en: str = Field(..., min_length=1, description="English body template text with placeholders")
    template_text_bn: str = Field(..., min_length=1, description="Bangla body template text with placeholders")
    footer_text_en: str | None = Field(None, max_length=255, description="English footer note")
    footer_text_bn: str | None = Field(None, max_length=255, description="Bangla footer note")
    chairman_name: str | None = Field(None, max_length=100, description="Chairman name printed on the certificate")
    co_chairman_name: str | None = Field(None, max_length=100, description="Co-chairman name printed on the certificate")

class CertificateResponse(BaseModel):
    model_config = ConfigDict(from_attributes=True)

    id: uuid.UUID
    application_id: uuid.UUID
    certificate_number: str
    verification_token: str
    issued_at: datetime
    is_active: bool
    pdf_url: str | None = None
    qr_code_url: str | None = None

class CertificateVerifyResponse(BaseModel):
    """
    Public schema for certificate verification.
    Includes only public, non-sensitive info to preserve privacy.
    """
    certificate_number: str
    service_title_en: str
    service_title_bn: str
    recipient_name_en: str
    recipient_name_bn: str
    issued_at: datetime
    union_name_en: str
    union_name_bn: str
    is_active: bool
