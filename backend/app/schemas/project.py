import uuid
from datetime import datetime
from typing import Optional, List
from pydantic import BaseModel, Field, ConfigDict


# Timeline Schemas
class ProjectTimelineUpdateBase(BaseModel):
    update_title_en: str = Field(..., min_length=2, max_length=150)
    update_title_bn: str = Field(..., min_length=2, max_length=150)
    update_description_en: str = Field(..., min_length=5)
    update_description_bn: str = Field(..., min_length=5)
    progress: int = Field(..., ge=0, le=100)


class ProjectTimelineUpdateCreate(ProjectTimelineUpdateBase):
    pass


class ProjectTimelineUpdateResponse(ProjectTimelineUpdateBase):
    id: uuid.UUID
    project_id: uuid.UUID
    updated_at: datetime

    model_config = ConfigDict(from_attributes=True)


# Project Schemas
class DevelopmentProjectBase(BaseModel):
    title_en: str = Field(..., min_length=2, max_length=150)
    title_bn: str = Field(..., min_length=2, max_length=150)
    description_en: str = Field(..., min_length=5)
    description_bn: str = Field(..., min_length=5)
    budget: float = Field(..., ge=0)
    location_en: str = Field(..., min_length=2, max_length=150)
    location_bn: str = Field(..., min_length=2, max_length=150)
    start_date: datetime
    end_date: datetime
    status: str = Field(default="PLANNING")
    progress: int = Field(default=0, ge=0, le=100)
    contractor_name_en: Optional[str] = Field(None, max_length=150)
    contractor_name_bn: Optional[str] = Field(None, max_length=150)


class DevelopmentProjectCreate(DevelopmentProjectBase):
    pass


class DevelopmentProjectUpdate(BaseModel):
    title_en: Optional[str] = Field(None, min_length=2, max_length=150)
    title_bn: Optional[str] = Field(None, min_length=2, max_length=150)
    description_en: Optional[str] = Field(None, min_length=5)
    description_bn: Optional[str] = Field(None, min_length=5)
    budget: Optional[float] = Field(None, ge=0)
    location_en: Optional[str] = Field(None, min_length=2, max_length=150)
    location_bn: Optional[str] = Field(None, min_length=2, max_length=150)
    start_date: Optional[datetime] = None
    end_date: Optional[datetime] = None
    status: Optional[str] = None
    progress: Optional[int] = Field(None, ge=0, le=100)
    contractor_name_en: Optional[str] = Field(None, max_length=150)
    contractor_name_bn: Optional[str] = Field(None, max_length=150)


class DevelopmentProjectResponse(DevelopmentProjectBase):
    id: uuid.UUID
    created_at: datetime
    updated_at: datetime
    timeline_updates: List[ProjectTimelineUpdateResponse] = []

    model_config = ConfigDict(from_attributes=True)
