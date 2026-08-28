import uuid
from datetime import datetime
from pydantic import BaseModel, ConfigDict, Field

class CropBase(BaseModel):
    name_en: str = Field(..., description="English crop name")
    name_bn: str = Field(..., description="Bengali crop name")
    season_en: str = Field(..., description="English season name (e.g. Rabi, Kharif-1)")
    season_bn: str = Field(..., description="Bengali season name (e.g. রবি, খরিপ-১)")
    sowing_time_en: str | None = Field(None, description="Sowing time guidelines (EN)")
    sowing_time_bn: str | None = Field(None, description="Sowing time guidelines (BN)")
    harvesting_time_en: str | None = Field(None, description="Harvesting time guidelines (EN)")
    harvesting_time_bn: str | None = Field(None, description="Harvesting time guidelines (BN)")
    description_en: str | None = Field(None, description="Description (EN)")
    description_bn: str | None = Field(None, description="Description (BN)")
    guidelines_en: str | None = Field(None, description="Detailed guidelines (EN)")
    guidelines_bn: str | None = Field(None, description="Detailed guidelines (BN)")

class CropCreate(CropBase):
    pass

class CropUpdate(CropBase):
    pass

class CropResponse(CropBase):
    model_config = ConfigDict(from_attributes=True)

    id: uuid.UUID
    created_at: datetime
    updated_at: datetime
