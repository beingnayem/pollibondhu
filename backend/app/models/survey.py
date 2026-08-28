import uuid
from sqlalchemy import Column, String, Boolean, DateTime, func, Text, ForeignKey, UniqueConstraint
from sqlalchemy.dialects.postgresql import UUID
from sqlalchemy.orm import relationship
from app.db.session import Base


class Survey(Base):
    """
    Database model representing surveys/polls published by the Union Parishad
    to gather citizen feedback.
    """
    __tablename__ = "surveys"

    id = Column(UUID(as_uuid=True), primary_key=True, default=uuid.uuid4)
    title_en = Column(String(150), nullable=False)
    title_bn = Column(String(150), nullable=False)
    description_en = Column(Text, nullable=False)
    description_bn = Column(Text, nullable=False)
    
    is_active = Column(Boolean, default=True, nullable=False)
    expires_at = Column(DateTime(timezone=True), nullable=True)
    
    created_at = Column(DateTime(timezone=True), server_default=func.now(), nullable=False)
    updated_at = Column(DateTime(timezone=True), server_default=func.now(), onupdate=func.now(), nullable=False)

    # Relationships
    questions = relationship("SurveyQuestion", back_populates="survey", cascade="all, delete-orphan")
    responses = relationship("SurveyResponse", back_populates="survey", cascade="all, delete-orphan")


class SurveyQuestion(Base):
    """
    Model representing individual questions within a survey.
    """
    __tablename__ = "survey_questions"

    id = Column(UUID(as_uuid=True), primary_key=True, default=uuid.uuid4)
    survey_id = Column(UUID(as_uuid=True), ForeignKey("surveys.id", ondelete="CASCADE"), nullable=False)
    
    question_text_en = Column(String(300), nullable=False)
    question_text_bn = Column(String(300), nullable=False)
    
    created_at = Column(DateTime(timezone=True), server_default=func.now(), nullable=False)

    # Relationships
    survey = relationship("Survey", back_populates="questions")
    options = relationship("SurveyOption", back_populates="question", cascade="all, delete-orphan")


class SurveyOption(Base):
    """
    Model representing choice options for a survey question.
    """
    __tablename__ = "survey_options"

    id = Column(UUID(as_uuid=True), primary_key=True, default=uuid.uuid4)
    question_id = Column(UUID(as_uuid=True), ForeignKey("survey_questions.id", ondelete="CASCADE"), nullable=False)
    
    option_text_en = Column(String(150), nullable=False)
    option_text_bn = Column(String(150), nullable=False)

    # Relationships
    question = relationship("SurveyQuestion", back_populates="options")


class SurveyResponse(Base):
    """
    Model indicating that a user submitted answers to a specific survey.
    Enforces the unique voting rule.
    """
    __tablename__ = "survey_responses"

    id = Column(UUID(as_uuid=True), primary_key=True, default=uuid.uuid4)
    survey_id = Column(UUID(as_uuid=True), ForeignKey("surveys.id", ondelete="CASCADE"), nullable=False)
    user_id = Column(UUID(as_uuid=True), ForeignKey("users.id", ondelete="CASCADE"), nullable=False)
    
    submitted_at = Column(DateTime(timezone=True), server_default=func.now(), nullable=False)

    # Relationships
    survey = relationship("Survey", back_populates="responses")
    user = relationship("User")
    answers = relationship("SurveyAnswer", back_populates="response", cascade="all, delete-orphan")

    __table_args__ = (
        UniqueConstraint("survey_id", "user_id", name="uq_survey_user_response"),
    )


class SurveyAnswer(Base):
    """
    Model representing actual option selected for a specific survey question.
    """
    __tablename__ = "survey_answers"

    id = Column(UUID(as_uuid=True), primary_key=True, default=uuid.uuid4)
    response_id = Column(UUID(as_uuid=True), ForeignKey("survey_responses.id", ondelete="CASCADE"), nullable=False)
    question_id = Column(UUID(as_uuid=True), ForeignKey("survey_questions.id", ondelete="CASCADE"), nullable=False)
    option_id = Column(UUID(as_uuid=True), ForeignKey("survey_options.id", ondelete="CASCADE"), nullable=False)

    # Relationships
    response = relationship("SurveyResponse", back_populates="answers")
    question = relationship("SurveyQuestion")
    option = relationship("SurveyOption")
