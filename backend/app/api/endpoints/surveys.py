import uuid
from typing import List, Any, Optional
from datetime import datetime
from fastapi import APIRouter, Depends, Query, status, HTTPException
from sqlalchemy.orm import Session
from sqlalchemy import func

from app.api import deps
from app.db.session import get_db
from app.models.survey import Survey, SurveyQuestion, SurveyOption, SurveyResponse, SurveyAnswer
from app.models.user import User
from app.core.permissions import Permission
from app.core.exceptions import ObjectNotFoundError, ValidationError
from app.schemas.survey import (
    SurveyCreate, SurveyUpdate, SurveyResponse as SurveySchema,
    SurveyVoteRequest, SurveyAnalyticsResponse, QuestionAnalytics, OptionAnalytics
)

router = APIRouter()


@router.get("", response_model=List[SurveySchema])
def list_surveys(
    db: Session = Depends(get_db),
    current_user: Optional[User] = Depends(deps.get_current_user_optional)
) -> Any:
    """
    List all active surveys. Includes counts and voting checks. Public access.
    """
    surveys = db.query(Survey).filter(Survey.is_active == True).order_by(Survey.created_at.desc()).all()
    
    results = []
    for s in surveys:
        resp_count = db.query(func.count(SurveyResponse.id)).filter(
            SurveyResponse.survey_id == s.id
        ).scalar()

        is_voted = False
        if current_user:
            is_voted = db.query(SurveyResponse).filter(
                SurveyResponse.survey_id == s.id,
                SurveyResponse.user_id == current_user.id
            ).first() is not None

        schema_data = SurveySchema.model_validate(s)
        schema_data.response_count = resp_count
        schema_data.is_voted_by_me = is_voted
        results.append(schema_data)

    return results


@router.get("/{id}", response_model=SurveySchema)
def get_survey(
    id: uuid.UUID,
    db: Session = Depends(get_db),
    current_user: Optional[User] = Depends(deps.get_current_user_optional)
) -> Any:
    """
    Retrieve single survey by ID. Public access.
    """
    s = db.query(Survey).filter(Survey.id == id).first()
    if not s:
        raise ObjectNotFoundError(
            message="Survey not found.",
            code="SURVEY_NOT_FOUND"
        )

    resp_count = db.query(func.count(SurveyResponse.id)).filter(
        SurveyResponse.survey_id == s.id
    ).scalar()

    is_voted = False
    if current_user:
        is_voted = db.query(SurveyResponse).filter(
            SurveyResponse.survey_id == s.id,
            SurveyResponse.user_id == current_user.id
        ).first() is not None

    schema_data = SurveySchema.model_validate(s)
    schema_data.response_count = resp_count
    schema_data.is_voted_by_me = is_voted
    return schema_data


@router.post("", response_model=SurveySchema, status_code=status.HTTP_201_CREATED)
def create_survey(
    payload: SurveyCreate,
    db: Session = Depends(get_db),
    current_user: User = Depends(deps.check_permission(Permission.MANAGE_SURVEYS))
) -> Any:
    """
    Creates a new survey with nested questions and options.
    Requires survey/content management permission.
    """
    survey = Survey(
        title_en=payload.title_en,
        title_bn=payload.title_bn,
        description_en=payload.description_en,
        description_bn=payload.description_bn,
        is_active=payload.is_active,
        expires_at=payload.expires_at
    )
    db.add(survey)
    db.flush()  # Generate survey ID

    for q_payload in payload.questions:
        question = SurveyQuestion(
            survey_id=survey.id,
            question_text_en=q_payload.question_text_en,
            question_text_bn=q_payload.question_text_bn
        )
        db.add(question)
        db.flush()

        for o_payload in q_payload.options:
            option = SurveyOption(
                question_id=question.id,
                option_text_en=o_payload.option_text_en,
                option_text_bn=o_payload.option_text_bn
            )
            db.add(option)

    db.commit()
    db.refresh(survey)

    # Convert to response schema
    schema_data = SurveySchema.model_validate(survey)
    schema_data.response_count = 0
    schema_data.is_voted_by_me = False
    return schema_data


@router.patch("/{id}", response_model=SurveySchema)
def update_survey(
    id: uuid.UUID,
    payload: SurveyUpdate,
    db: Session = Depends(get_db),
    current_user: User = Depends(deps.check_permission(Permission.MANAGE_SURVEYS))
) -> Any:
    """
    Updates basic survey attributes.
    Requires survey management permission.
    """
    survey = db.query(Survey).filter(Survey.id == id).first()
    if not survey:
        raise ObjectNotFoundError(
            message="Survey not found.",
            code="SURVEY_NOT_FOUND"
        )

    update_data = payload.model_dump(exclude_unset=True)
    for field, value in update_data.items():
        setattr(survey, field, value)

    db.commit()
    db.refresh(survey)

    # Convert to response schema
    schema_data = SurveySchema.model_validate(survey)
    return schema_data


@router.delete("/{id}", status_code=status.HTTP_204_NO_CONTENT)
def delete_survey(
    id: uuid.UUID,
    db: Session = Depends(get_db),
    current_user: User = Depends(deps.check_permission(Permission.MANAGE_SURVEYS))
) -> None:
    """
    Deletes a survey and all associated answers.
    Requires survey management permission.
    """
    survey = db.query(Survey).filter(Survey.id == id).first()
    if not survey:
        raise ObjectNotFoundError(
            message="Survey not found.",
            code="SURVEY_NOT_FOUND"
        )
    db.delete(survey)
    db.commit()


@router.post("/{id}/vote", status_code=status.HTTP_204_NO_CONTENT)
def submit_vote(
    id: uuid.UUID,
    payload: SurveyVoteRequest,
    db: Session = Depends(get_db),
    current_user: User = Depends(deps.get_current_active_user)
) -> None:
    """
    Submits vote responses from a citizen for a survey.
    Validates expiration and prevents double voting.
    """
    survey = db.query(Survey).filter(Survey.id == id, Survey.is_active == True).first()
    if not survey:
        raise ObjectNotFoundError(
            message="Survey not found or is inactive.",
            code="SURVEY_NOT_FOUND"
        )

    # Expiry check
    if survey.expires_at and survey.expires_at < datetime.now(survey.expires_at.tzinfo):
        raise ValidationError(
            message="This survey has expired and is closed to new responses.",
            code="SURVEY_EXPIRED"
        )

    # Double voting check
    existing = db.query(SurveyResponse).filter(
        SurveyResponse.survey_id == id,
        SurveyResponse.user_id == current_user.id
    ).first()
    if existing:
        raise ValidationError(
            message="You have already participated in this survey.",
            code="DUPLICATE_VOTE"
        )

    # Validate answers match actual question IDs and option IDs inside the survey
    questions = db.query(SurveyQuestion).filter(SurveyQuestion.survey_id == id).all()
    q_ids = {q.id for q in questions}
    
    submitted_q_ids = set()
    answers_to_create = []

    for ans in payload.answers:
        if ans.question_id not in q_ids:
            raise ValidationError(
                message=f"Question ID {ans.question_id} does not belong to this survey.",
                code="INVALID_QUESTION"
            )
        
        # Verify option belongs to question
        option = db.query(SurveyOption).filter(
            SurveyOption.id == ans.option_id,
            SurveyOption.question_id == ans.question_id
        ).first()
        if not option:
            raise ValidationError(
                message=f"Option ID {ans.option_id} is not valid for question {ans.question_id}.",
                code="INVALID_OPTION"
            )

        submitted_q_ids.add(ans.question_id)
        answers_to_create.append(ans)

    # Verify all questions in the survey are answered
    if len(submitted_q_ids) != len(q_ids):
        raise ValidationError(
            message="Please answer all questions in the survey.",
            code="INCOMPLETE_SURVEY"
        )

    # Register response entry
    response = SurveyResponse(survey_id=id, user_id=current_user.id)
    db.add(response)
    db.flush()

    for ans in answers_to_create:
        answer = SurveyAnswer(
            response_id=response.id,
            question_id=ans.question_id,
            option_id=ans.option_id
        )
        db.add(answer)

    db.commit()


@router.get("/{id}/analytics", response_model=SurveyAnalyticsResponse)
def get_survey_analytics(
    id: uuid.UUID,
    db: Session = Depends(get_db),
    current_user: User = Depends(deps.check_permission(Permission.MANAGE_SURVEYS))
) -> Any:
    """
    Calculates aggregated voting details for admin analytics representation.
    """
    survey = db.query(Survey).filter(Survey.id == id).first()
    if not survey:
        raise ObjectNotFoundError(
            message="Survey not found.",
            code="SURVEY_NOT_FOUND"
        )

    total_submissions = db.query(func.count(SurveyResponse.id)).filter(
        SurveyResponse.survey_id == id
    ).scalar()

    questions_analytics = []

    # Get questions
    questions = db.query(SurveyQuestion).filter(SurveyQuestion.survey_id == id).all()
    for q in questions:
        total_q_answers = db.query(func.count(SurveyAnswer.id)).filter(
            SurveyAnswer.question_id == q.id
        ).scalar() or 1 # Avoid division by zero
        
        options_analytics = []
        options = db.query(SurveyOption).filter(SurveyOption.question_id == q.id).all()
        for o in options:
            votes = db.query(func.count(SurveyAnswer.id)).filter(
                SurveyAnswer.question_id == q.id,
                SurveyAnswer.option_id == o.id
            ).scalar()

            percentage = round((votes / total_q_answers) * 100, 2) if total_q_answers > 0 else 0.0

            options_analytics.append(
                OptionAnalytics(
                    option_id=o.id,
                    option_text_en=o.option_text_en,
                    option_text_bn=o.option_text_bn,
                    votes_count=votes,
                    percentage=percentage
                )
            )

        questions_analytics.append(
            QuestionAnalytics(
                question_id=q.id,
                question_text_en=q.question_text_en,
                question_text_bn=q.question_text_bn,
                total_responses=total_q_answers if total_q_answers > 1 else (total_submissions or 0),
                options=options_analytics
            )
        )

    return SurveyAnalyticsResponse(
        survey_id=id,
        title_en=survey.title_en,
        title_bn=survey.title_bn,
        total_submissions=total_submissions,
        questions=questions_analytics
    )
