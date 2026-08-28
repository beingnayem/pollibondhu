import uuid
from datetime import datetime
from pydantic import BaseModel, Field, field_validator, model_validator, ConfigDict

class AnnouncementCreate(BaseModel):
    title_en: str = Field(..., min_length=1, max_length=150, description="Title in English")
    title_bn: str = Field(..., min_length=1, max_length=150, description="Title in Bangla")
    content_en: str = Field(..., min_length=1, description="Content in English")
    content_bn: str = Field(..., min_length=1, description="Content in Bangla")
    status: str = Field("Draft", description="Status (Draft, Published, Scheduled)")
    target_type: str = Field("All", description="Audience targeting category (All, Ward, Group)")
    target_value: str | None = Field(None, max_length=100, description="Target context value (e.g. Ward number '3' or group name)")
    scheduled_at: datetime | None = Field(None, description="Future release date for Scheduled status")
    expires_at: datetime | None = Field(None, description="Optional expiry date to auto-hide the announcement")

    @field_validator("status")
    @classmethod
    def validate_status(cls, v: str) -> str:
        valid_statuses = ["Draft", "Published", "Scheduled"]
        if v not in valid_statuses:
            raise ValueError(f"Status must be one of: {', '.join(valid_statuses)}")
        return v

    @field_validator("target_type")
    @classmethod
    def validate_target_type(cls, v: str) -> str:
        valid_types = ["All", "Ward", "Group"]
        if v not in valid_types:
            raise ValueError(f"Target type must be one of: {', '.join(valid_types)}")
        return v

    @model_validator(mode="after")
    def validate_schedule_and_expiry(self) -> "AnnouncementCreate":
        # Check that scheduled_at is provided if status is Scheduled
        if self.status == "Scheduled" and not self.scheduled_at:
            raise ValueError("scheduled_at timestamp is required when status is 'Scheduled'")
        
        # Check that expires_at is in the future relative to scheduled_at or now
        if self.expires_at:
            reference_time = self.scheduled_at if self.status == "Scheduled" and self.scheduled_at else datetime.now(self.expires_at.tzinfo)
            if self.expires_at <= reference_time:
                raise ValueError("expires_at must be in the future relative to the publication time")
        
        # Ensure target_value is present for Ward or Group targeting
        if self.target_type in ["Ward", "Group"] and not self.target_value:
            raise ValueError(f"target_value is required when target_type is '{self.target_type}'")

        return self

class AnnouncementUpdate(AnnouncementCreate):
    pass

class AnnouncementResponse(BaseModel):
    model_config = ConfigDict(from_attributes=True)

    id: uuid.UUID
    title_en: str
    title_bn: str
    content_en: str
    content_bn: str
    status: str
    target_type: str
    target_value: str | None
    scheduled_at: datetime | None
    expires_at: datetime | None
    created_at: datetime
    updated_at: datetime
    author_id: uuid.UUID | None
