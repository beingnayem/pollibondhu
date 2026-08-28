import uuid
from datetime import datetime
from pydantic import BaseModel, Field, field_validator, ConfigDict


class ComplaintCreate(BaseModel):
    title: str = Field(..., min_length=1, max_length=150, description="Title of the complaint")
    description: str = Field(..., min_length=1, max_length=5000, description="Detailed description of the issue")
    category: str = Field(..., min_length=1, max_length=50, description="Category of the complaint")
    location: str | None = Field(None, max_length=255, description="Specific location of the issue")
    ward_number: int = Field(..., description="Ward number (1-9)")
    media_url: str | None = Field(None, max_length=255, description="Optional photo or attachment URL")
    is_anonymous: bool = Field(False, description="Hide the filer's identity from public view")
    priority: str = Field("Medium", description="Priority level: Low, Medium, High, Critical")

    @field_validator("title", "description", "category")
    @classmethod
    def validate_not_empty(cls, v: str) -> str:
        if not v.strip():
            raise ValueError("Field cannot be empty or whitespace only.")
        return v

    @field_validator("ward_number")
    @classmethod
    def validate_ward_number(cls, v: int) -> int:
        if not (1 <= v <= 9):
            raise ValueError("Ward number must be between 1 and 9 inclusive.")
        return v

    @field_validator("priority")
    @classmethod
    def validate_priority(cls, v: str) -> str:
        if v not in ["Low", "Medium", "High", "Critical"]:
            raise ValueError("Priority must be one of: Low, Medium, High, Critical.")
        return v


class ComplaintResponse(BaseModel):
    model_config = ConfigDict(from_attributes=True)

    id: uuid.UUID
    citizen_id: uuid.UUID | None
    title: str
    description: str
    category: str
    location: str | None
    ward_number: int
    media_url: str | None
    is_anonymous: bool
    priority: str
    status: str
    assigned_officer_id: uuid.UUID | None
    created_at: datetime
    updated_at: datetime


class ComplaintStatusUpdate(BaseModel):
    status: str = Field(..., description="New status value")
    notes: str | None = Field(None, max_length=1000, description="Optional notes regarding the update")

    @field_validator("status")
    @classmethod
    def validate_status(cls, v: str) -> str:
        if v not in ["SUBMITTED", "UNDER_REVIEW", "ASSIGNED", "IN_PROGRESS", "RESOLVED", "CLOSED", "REJECTED"]:
            raise ValueError("Status must be one of: SUBMITTED, UNDER_REVIEW, ASSIGNED, IN_PROGRESS, RESOLVED, CLOSED, REJECTED.")
        return v


class ComplaintTimelineEntryResponse(BaseModel):
    model_config = ConfigDict(from_attributes=True)

    id: uuid.UUID
    complaint_id: uuid.UUID
    status: str
    notes: str | None
    actor_id: uuid.UUID | None
    created_at: datetime


class ComplaintPaginatedResponse(BaseModel):
    items: list[ComplaintResponse]
    total: int
    page: int
    limit: int
    pages: int


class ComplaintAssignment(BaseModel):
    officer_id: uuid.UUID | None = Field(..., description="ID of the officer to assign, or None to unassign")



