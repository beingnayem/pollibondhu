from pydantic import BaseModel, Field
from typing import Optional


class ProfileUpdate(BaseModel):
    full_name_en: Optional[str] = Field(None, min_length=3, max_length=100)
    full_name_bn: Optional[str] = Field(None, min_length=3, max_length=100)
    ward_number: Optional[int] = Field(None, ge=1, le=9)
    village: Optional[str] = Field(None, min_length=2, max_length=100)


class PasswordChange(BaseModel):
    current_password: str = Field(..., min_length=1)
    new_password: str = Field(..., min_length=8, max_length=128)
