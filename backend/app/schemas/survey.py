import uuid
from datetime import datetime
from typing import Optional, List
from pydantic import BaseModel, Field, ConfigDict


# Option Schema
class SurveyOptionBase(BaseModel):
    option_text_en: str = Field(..., min_length=1, max_length=150)
    option_text_bn: str = Field(..., min_length=1, max_length=150)


class SurveyOptionCreate(SurveyOptionBase):
    pass


class SurveyOptionResponse(SurveyOptionBase):
    id: uuid.UUID
    question_id: uuid.UUID

    model_config = ConfigDict(from_attributes=True)


# Question Schema
class SurveyQuestionBase(BaseModel):
    question_text_en: str = Field(..., min_length=2, max_length=300)
    question_text_bn: str = Field(..., min_length=2, max_length=300)


class SurveyQuestionCreate(SurveyQuestionBase):
    options: List[SurveyOptionCreate] = Field(..., min_items=2, description="At least two choices required")


class SurveyQuestionResponse(SurveyQuestionBase):
    id: uuid.UUID
    survey_id: uuid.UUID
    options: List[SurveyOptionResponse] = []

    model_config = ConfigDict(from_attributes=True)


# Survey Schema
class SurveyBase(BaseModel):
    title_en: str = Field(..., min_length=2, max_length=150)
    title_bn: str = Field(..., min_length=2, max_length=150)
    description_en: str = Field(..., min_length=5)
    description_bn: str = Field(..., min_length=5)
    is_active: bool = True
    expires_at: Optional[datetime] = None


class SurveyCreate(SurveyBase):
    questions: List[SurveyQuestionCreate] = Field(..., min_items=1, description="At least one question required")


class SurveyUpdate(BaseModel):
    title_en: Optional[str] = Field(None, min_length=2, max_length=150)
    title_bn: Optional[str] = Field(None, min_length=2, max_length=150)
    description_en: Optional[str] = Field(None, min_length=5)
    description_bn: Optional[str] = Field(None, min_length=5)
    is_active: Optional[bool] = None
    expires_at: Optional[datetime] = None


class SurveyResponse(SurveyBase):
    id: uuid.UUID
    created_at: datetime
    updated_at: datetime
    questions: List[SurveyQuestionResponse] = []
    
    # Custom attributes annotated dynamically
    response_count: int = 0
    is_voted_by_me: bool = False

    model_config = ConfigDict(from_attributes=True)


# Answer Submission Schema
class SurveyAnswerSubmission(BaseModel):
    question_id: uuid.UUID
    option_id: uuid.UUID


class SurveyVoteRequest(BaseModel):
    answers: List[SurveyAnswerSubmission] = Field(..., min_items=1)


# Analytics Report Schemas
class OptionAnalytics(BaseModel):
    option_id: uuid.UUID
    option_text_en: str
    option_text_bn: str
    votes_count: int
    percentage: float


class QuestionAnalytics(BaseModel):
    question_id: uuid.UUID
    question_text_en: str
    question_text_bn: str
    total_responses: int
    options: List[OptionAnalytics] = []


class SurveyAnalyticsResponse(BaseModel):
    survey_id: uuid.UUID
    title_en: str
    title_bn: str
    total_submissions: int
    questions: List[QuestionAnalytics] = []
