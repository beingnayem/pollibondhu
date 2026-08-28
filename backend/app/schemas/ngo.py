import uuid
from datetime import datetime
from typing import Optional
from pydantic import BaseModel, EmailStr, Field, ConfigDict, field_validator, HttpUrl


class NgoBase(BaseModel):
    name_en: str = Field(..., min_length=2, max_length=150)
    name_bn: str = Field(..., min_length=2, max_length=150)
    category: str = Field(..., min_length=2, max_length=100)
    description_en: str = Field(..., min_length=5)
    description_bn: str = Field(..., min_length=5)
    phone: str = Field(..., min_length=5, max_length=30)
    email: Optional[str] = None
    website: Optional[str] = None
    office_address_en: str = Field(..., min_length=5, max_length=300)
    office_address_bn: str = Field(..., min_length=5, max_length=300)
    contact_person_en: Optional[str] = Field(None, max_length=100)
    contact_person_bn: Optional[str] = Field(None, max_length=100)
    is_active: bool = True

    @field_validator("email")
    @classmethod
    def validate_email_format(cls, v: Optional[str]) -> Optional[str]:
        if v:
            v = v.strip()
            if not v:
                return None
            # Simple check
            if "@" not in v:
                raise ValueError("Invalid email format")
        return v


class NgoCreate(NgoBase):
    pass


class NgoUpdate(BaseModel):
    name_en: Optional[str] = Field(None, min_length=2, max_length=150)
    name_bn: Optional[str] = Field(None, min_length=2, max_length=150)
    category: Optional[str] = Field(None, min_length=2, max_length=100)
    description_en: Optional[str] = Field(None, min_length=5)
    description_bn: Optional[str] = Field(None, min_length=5)
    phone: Optional[str] = Field(None, min_length=5, max_length=30)
    email: Optional[str] = None
    website: Optional[str] = None
    office_address_en: Optional[str] = Field(None, min_length=5, max_length=300)
    office_address_bn: Optional[str] = Field(None, min_length=5, max_length=300)
    contact_person_en: Optional[str] = Field(None, max_length=100)
    contact_person_bn: Optional[str] = Field(None, max_length=100)
    is_active: Optional[bool] = None


class NgoResponse(NgoBase):
    id: uuid.UUID
    created_at: datetime
    updated_at: datetime

    model_config = ConfigDict(from_attributes=True)
