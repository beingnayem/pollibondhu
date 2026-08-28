import uuid
from datetime import datetime
from typing import Optional, List
from pydantic import BaseModel, Field, ConfigDict


class EventBase(BaseModel):
    title_en: str = Field(..., min_length=2, max_length=150)
    title_bn: str = Field(..., min_length=2, max_length=150)
    description_en: str = Field(..., min_length=5)
    description_bn: str = Field(..., min_length=5)
    event_date: datetime
    location_en: str = Field(..., min_length=2, max_length=200)
    location_bn: str = Field(..., min_length=2, max_length=200)
    max_participants: Optional[int] = Field(None, ge=1)
    is_active: bool = True


class EventCreate(EventBase):
    pass


class EventUpdate(BaseModel):
    title_en: Optional[str] = Field(None, min_length=2, max_length=150)
    title_bn: Optional[str] = Field(None, min_length=2, max_length=150)
    description_en: Optional[str] = Field(None, min_length=5)
    description_bn: Optional[str] = Field(None, min_length=5)
    event_date: Optional[datetime] = None
    location_en: Optional[str] = Field(None, min_length=2, max_length=200)
    location_bn: Optional[str] = Field(None, min_length=2, max_length=200)
    max_participants: Optional[int] = Field(None, ge=1)
    is_active: Optional[bool] = None


class UserSummary(BaseModel):
    id: uuid.UUID
    phone: str
    role: str
    
    # We can retrieve profile full name dynamically if needed, but simple phone is standard
    model_config = ConfigDict(from_attributes=True)


class EventRegistrationResponse(BaseModel):
    id: uuid.UUID
    event_id: uuid.UUID
    user_id: uuid.UUID
    registered_at: datetime
    user: Optional[UserSummary] = None

    model_config = ConfigDict(from_attributes=True)


class EventResponse(EventBase):
    id: uuid.UUID
    created_at: datetime
    updated_at: datetime
    registration_count: int = 0
    is_registered_by_me: bool = False

    model_config = ConfigDict(from_attributes=True)


class EventResponseWithRegistrations(EventResponse):
    registrations: List[EventRegistrationResponse] = []
