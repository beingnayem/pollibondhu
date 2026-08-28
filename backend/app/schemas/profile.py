from pydantic import BaseModel, Field
from typing import Optional


class ProfileUpdate(BaseModel):
    full_name_en: Optional[str] = Field(None, min_length=3, max_length=100)
    full_name_bn: Optional[str] = Field(None, min_length=3, max_length=100)
    ward_number: Optional[int] = Field(None, ge=1, le=9)
    village: Optional[str] = Field(None, min_length=2, max_length=100)
