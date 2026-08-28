import uuid
from datetime import datetime
from typing import Optional
from pydantic import BaseModel, Field, ConfigDict


class EmergencyContactBase(BaseModel):
    name_en: str = Field(..., min_length=2, max_length=150)
    name_bn: str = Field(..., min_length=2, max_length=150)
    phone: str = Field(..., min_length=3, max_length=30)
    category: str = Field(..., min_length=2, max_length=100)
    is_active: bool = True


class EmergencyContactCreate(EmergencyContactBase):
    pass


class EmergencyContactUpdate(BaseModel):
    name_en: Optional[str] = Field(None, min_length=2, max_length=150)
    name_bn: Optional[str] = Field(None, min_length=2, max_length=150)
    phone: Optional[str] = Field(None, min_length=3, max_length=30)
    category: Optional[str] = Field(None, min_length=2, max_length=100)
    is_active: Optional[bool] = None


class EmergencyContactResponse(EmergencyContactBase):
    id: uuid.UUID
    created_at: datetime
    updated_at: datetime

    model_config = ConfigDict(from_attributes=True)
