import uuid
from pydantic import BaseModel, Field, ConfigDict


class UnionResponseSchema(BaseModel):
    model_config = ConfigDict(from_attributes=True)

    id: uuid.UUID
    name_en: str
    name_bn: str
    upazila: str
    district: str
    bkash_number: str | None = None
    nagad_number: str | None = None
    payment_instructions: str | None = None
    payment_screenshot_required: bool = False


class UnionSettingsUpdate(BaseModel):
    bkash_number: str | None = Field(None, max_length=15, description="Union bKash payment account phone number")
    nagad_number: str | None = Field(None, max_length=15, description="Union Nagad payment account phone number")
    payment_instructions: str | None = Field(None, max_length=500, description="MFS instructions displayed to citizen")
    payment_screenshot_required: bool = Field(False, description="Whether citizen must upload payment screenshot file")
