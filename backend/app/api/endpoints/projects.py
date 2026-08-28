import uuid
from typing import List, Any
from fastapi import APIRouter, Depends, status
from sqlalchemy.orm import Session

from app.api import deps
from app.db.session import get_db
from app.models.project import DevelopmentProject, ProjectTimelineUpdate
from app.models.user import User
from app.core.permissions import Permission
from app.core.exceptions import ObjectNotFoundError, ValidationError
from app.schemas.project import (
    DevelopmentProjectCreate, DevelopmentProjectUpdate, DevelopmentProjectResponse,
    ProjectTimelineUpdateCreate, ProjectTimelineUpdateResponse
)

router = APIRouter()


@router.get("", response_model=List[DevelopmentProjectResponse])
def list_projects(
    db: Session = Depends(get_db)
) -> Any:
    """
    Lists all Union development projects chronologically. Public access.
    """
    return db.query(DevelopmentProject).order_by(DevelopmentProject.start_date.desc()).all()


@router.get("/{id}", response_model=DevelopmentProjectResponse)
def get_project(
    id: uuid.UUID,
    db: Session = Depends(get_db)
) -> Any:
    """
    Retrieves detailed development project profile and its milestone timeline. Public access.
    """
    project = db.query(DevelopmentProject).filter(DevelopmentProject.id == id).first()
    if not project:
        raise ObjectNotFoundError(
            message="Development project not found.",
            code="PROJECT_NOT_FOUND"
        )
    return project


@router.post("", response_model=DevelopmentProjectResponse, status_code=status.HTTP_201_CREATED)
def create_project(
    payload: DevelopmentProjectCreate,
    db: Session = Depends(get_db),
    current_user: User = Depends(deps.check_permission(Permission.UPDATE_PROJECTS))
) -> Any:
    """
    Creates a new development project.
    Requires project update permissions.
    """
    if payload.end_date < payload.start_date:
        raise ValidationError(
            message="Project completion date cannot precede its scheduled start date.",
            code="INVALID_PROJECT_DATES"
        )

    project = DevelopmentProject(
        title_en=payload.title_en,
        title_bn=payload.title_bn,
        description_en=payload.description_en,
        description_bn=payload.description_bn,
        budget=payload.budget,
        location_en=payload.location_en,
        location_bn=payload.location_bn,
        start_date=payload.start_date,
        end_date=payload.end_date,
        status=payload.status,
        progress=payload.progress,
        contractor_name_en=payload.contractor_name_en,
        contractor_name_bn=payload.contractor_name_bn
    )
    db.add(project)
    db.commit()
    db.refresh(project)
    return project


@router.patch("/{id}", response_model=DevelopmentProjectResponse)
def update_project(
    id: uuid.UUID,
    payload: DevelopmentProjectUpdate,
    db: Session = Depends(get_db),
    current_user: User = Depends(deps.check_permission(Permission.UPDATE_PROJECTS))
) -> Any:
    """
    Updates general metadata of a development project.
    Requires project update permissions.
    """
    project = db.query(DevelopmentProject).filter(DevelopmentProject.id == id).first()
    if not project:
        raise ObjectNotFoundError(
            message="Development project not found.",
            code="PROJECT_NOT_FOUND"
        )

    update_data = payload.model_dump(exclude_unset=True)
    
    # Date logic validation
    start = payload.start_date or project.start_date
    end = payload.end_date or project.end_date
    if end < start:
        raise ValidationError(
            message="Project completion date cannot precede its scheduled start date.",
            code="INVALID_PROJECT_DATES"
        )

    for field, value in update_data.items():
        setattr(project, field, value)

    db.commit()
    db.refresh(project)
    return project


@router.delete("/{id}", status_code=status.HTTP_204_NO_CONTENT)
def delete_project(
    id: uuid.UUID,
    db: Session = Depends(get_db),
    current_user: User = Depends(deps.check_permission(Permission.UPDATE_PROJECTS))
) -> None:
    """
    Deletes a development project and all timeline update records.
    Requires project update permissions.
    """
    project = db.query(DevelopmentProject).filter(DevelopmentProject.id == id).first()
    if not project:
        raise ObjectNotFoundError(
            message="Development project not found.",
            code="PROJECT_NOT_FOUND"
        )
    db.delete(project)
    db.commit()


@router.post("/{id}/updates", response_model=ProjectTimelineUpdateResponse, status_code=status.HTTP_201_CREATED)
def add_timeline_update(
    id: uuid.UUID,
    payload: ProjectTimelineUpdateCreate,
    db: Session = Depends(get_db),
    current_user: User = Depends(deps.check_permission(Permission.UPDATE_PROJECTS))
) -> Any:
    """
    Publishes a chronological progress update for a project, updating the parent project's current progress.
    Requires project update permissions.
    """
    project = db.query(DevelopmentProject).filter(DevelopmentProject.id == id).first()
    if not project:
        raise ObjectNotFoundError(
            message="Development project not found.",
            code="PROJECT_NOT_FOUND"
        )

    # Insert timeline update
    timeline_update = ProjectTimelineUpdate(
        project_id=id,
        update_title_en=payload.update_title_en,
        update_title_bn=payload.update_title_bn,
        update_description_en=payload.update_description_en,
        update_description_bn=payload.update_description_bn,
        progress=payload.progress
    )
    db.add(timeline_update)

    # Sync project overall progress to this update's progress status
    project.progress = payload.progress
    
    db.commit()
    db.refresh(timeline_update)
    return timeline_update


@router.delete("/updates/{update_id}", status_code=status.HTTP_204_NO_CONTENT)
def delete_timeline_update(
    update_id: uuid.UUID,
    db: Session = Depends(get_db),
    current_user: User = Depends(deps.check_permission(Permission.UPDATE_PROJECTS))
) -> None:
    """
    Deletes a timeline update record.
    Requires project update permissions.
    """
    timeline_update = db.query(ProjectTimelineUpdate).filter(ProjectTimelineUpdate.id == update_id).first()
    if not timeline_update:
        raise ObjectNotFoundError(
            message="Timeline update record not found.",
            code="UPDATE_NOT_FOUND"
        )
    db.delete(timeline_update)
    db.commit()
