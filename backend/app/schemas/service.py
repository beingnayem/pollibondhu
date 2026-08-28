import uuid
from datetime import datetime
from decimal import Decimal
from pydantic import BaseModel, Field, field_validator, ConfigDict
from app.schemas.certificate import CertificateTemplateSchema


class ServiceFieldCreate(BaseModel):
    name: str = Field(..., min_length=1, max_length=100, description="Field slug/key identifier")
    label_en: str = Field(..., min_length=1, max_length=150, description="Field label in English")
    label_bn: str = Field(..., min_length=1, max_length=150, description="Field label in Bangla")
    field_type: str = Field(..., description="Type of input field")
    is_required: bool = Field(False, description="Whether the field is mandatory")
    options: list[str] | None = Field(None, description="Selectable options list for options-based fields")
    placeholder_en: str | None = Field(None, max_length=150, description="English placeholder text")
    placeholder_bn: str | None = Field(None, max_length=150, description="Bangla placeholder text")
    order: int = Field(0, description="Ordering priority index")

    @field_validator("field_type")
    @classmethod
    def validate_field_type(cls, v: str) -> str:
        valid_types = ["text", "textarea", "number", "date", "select", "radio", "checkbox", "file", "phone", "NID"]
        if v not in valid_types:
            raise ValueError(f"Field type must be one of: {', '.join(valid_types)}")
        return v


class ServiceFieldResponse(BaseModel):
    model_config = ConfigDict(from_attributes=True)

    id: uuid.UUID
    form_id: uuid.UUID
    name: str
    label_en: str
    label_bn: str
    field_type: str
    is_required: bool
    options: list[str] | None
    placeholder_en: str | None
    placeholder_bn: str | None
    order: int


class ServiceDocumentRequirementCreate(BaseModel):
    name_en: str = Field(..., min_length=1, max_length=150, description="Document type name in English")
    name_bn: str = Field(..., min_length=1, max_length=150, description="Document type name in Bangla")
    is_mandatory: bool = Field(True, description="Whether this document upload is mandatory")
    description_en: str | None = Field(None, max_length=1000, description="Optional description in English")
    description_bn: str | None = Field(None, max_length=1000, description="Optional description in Bangla")

    @field_validator("name_en", "name_bn")
    @classmethod
    def validate_not_empty(cls, v: str) -> str:
        if not v.strip():
            raise ValueError("Document requirement name cannot be empty or whitespace only.")
        return v


class ServiceDocumentRequirementResponse(BaseModel):
    model_config = ConfigDict(from_attributes=True)

    id: uuid.UUID
    form_id: uuid.UUID
    name_en: str
    name_bn: str
    is_mandatory: bool
    description_en: str | None
    description_bn: str | None


class ServiceWorkflowStepCreate(BaseModel):
    step_number: int = Field(..., description="Workflow step sequence number")
    name_en: str = Field(..., min_length=1, max_length=150, description="Step name in English")
    name_bn: str = Field(..., min_length=1, max_length=150, description="Step name in Bangla")
    responsible_role: str = Field(..., description="Role responsible for performing or authorizing this step")
    description_en: str | None = Field(None, max_length=1000, description="Optional description in English")
    description_bn: str | None = Field(None, max_length=1000, description="Optional description in Bangla")

    @field_validator("step_number")
    @classmethod
    def validate_step_number(cls, v: int) -> int:
        if v < 1:
            raise ValueError("Step number must be 1 or greater.")
        return v

    @field_validator("responsible_role")
    @classmethod
    def validate_responsible_role(cls, v: str) -> str:
        valid_roles = ["SuperAdmin", "UnionAdmin", "ServiceOfficer", "AgricultureOfficer", "Moderator"]
        if v not in valid_roles:
            raise ValueError(f"Responsible role must be one of: {', '.join(valid_roles)}")
        return v


class ServiceWorkflowStepResponse(BaseModel):
    model_config = ConfigDict(from_attributes=True)

    id: uuid.UUID
    form_id: uuid.UUID
    step_number: int
    name_en: str
    name_bn: str
    responsible_role: str
    description_en: str | None
    description_bn: str | None


class ServiceFormCreate(BaseModel):
    title_en: str = Field(..., min_length=1, max_length=150, description="Service title in English")
    title_bn: str = Field(..., min_length=1, max_length=150, description="Service title in Bangla")
    fee_amount: Decimal = Field(Decimal("0.00"), description="Fee required for the service application")
    processing_time: str | None = Field(None, max_length=100, description="Estimated processing duration")
    schema_definition: dict = Field(..., description="Configuration template defining form inputs")
    is_active: bool = Field(True, description="Active status of the service")
    fields: list[ServiceFieldCreate] = Field(default_factory=list, description="Associated custom fields definitions list")
    document_requirements: list[ServiceDocumentRequirementCreate] = Field(default_factory=list, description="Associated document requirements list")
    workflow_steps: list[ServiceWorkflowStepCreate] = Field(default_factory=list, description="Associated workflow steps configurations list")
    certificate_template: CertificateTemplateSchema | None = Field(None, description="Optional certificate template configuration")

    @field_validator("title_en", "title_bn")
    @classmethod
    def validate_not_empty(cls, v: str) -> str:
        if not v.strip():
            raise ValueError("Field cannot be empty or whitespace only.")
        return v

    @field_validator("fee_amount")
    @classmethod
    def validate_fee_amount(cls, v: Decimal) -> Decimal:
        if v < 0:
            raise ValueError("Fee amount cannot be negative.")
        return v


class ServiceFormResponse(BaseModel):
    model_config = ConfigDict(from_attributes=True)

    id: uuid.UUID
    title_en: str
    title_bn: str
    fee_amount: Decimal
    processing_time: str | None
    schema_definition: dict
    is_active: bool
    created_at: datetime
    fields: list[ServiceFieldResponse] = []
    document_requirements: list[ServiceDocumentRequirementResponse] = []
    workflow_steps: list[ServiceWorkflowStepResponse] = []
    certificate_template: CertificateTemplateSchema | None = None
