import uuid
from typing import List, Any
from fastapi import APIRouter, Depends, status
from sqlalchemy.orm import Session

from app.api import deps
from app.db.session import get_db
from app.models.union import Union
from app.models.user import User
from app.core.permissions import Role
from app.core.exceptions import PermissionDeniedError, ObjectNotFoundError
from app.schemas.union import UnionResponseSchema, UnionSettingsUpdate

router = APIRouter()


@router.get("", response_model=List[UnionResponseSchema])
def list_unions(db: Session = Depends(get_db)) -> Any:
    """
    Retrieves the list of registered Union Parishads with payment configuration details.
    """
    return db.query(Union).order_by(Union.name_en.asc()).all()


@router.get("/settings", response_model=UnionResponseSchema)
def get_current_union_settings(
    db: Session = Depends(get_db),
    current_user: User = Depends(deps.get_current_active_user)
) -> Any:
    """
    Retrieves the specific payment configuration settings for the active Union Parishad.
    """
    union = db.query(Union).first()
    if not union:
        raise ObjectNotFoundError(message="Union not found.")
    return union


@router.patch("/settings", response_model=UnionResponseSchema)
def update_current_union_settings(
    payload: UnionSettingsUpdate,
    db: Session = Depends(get_db),
    current_user: User = Depends(deps.get_current_active_user)
) -> Any:
    """
    Updates the active Union's bKash/Nagad settings.
    """
    if current_user.role not in [Role.SUPER_ADMIN, Role.UNION_ADMIN]:
        raise PermissionDeniedError(message="Administrative permissions required to update union settings.")

    union = db.query(Union).first()
    if not union:
        raise ObjectNotFoundError(message="Union Parishad not found.")

    if payload.bkash_number is not None:
        union.bkash_number = payload.bkash_number
    if payload.nagad_number is not None:
        union.nagad_number = payload.nagad_number
    if payload.payment_instructions is not None:
        union.payment_instructions = payload.payment_instructions
    if payload.payment_screenshot_required is not None:
        union.payment_screenshot_required = payload.payment_screenshot_required

    db.commit()
    db.refresh(union)
    return union


@router.get("/{id}/settings", response_model=UnionResponseSchema)
def get_union_settings(
    id: uuid.UUID,
    db: Session = Depends(get_db),
    current_user: User = Depends(deps.get_current_active_user)
) -> Any:
    """
    Retrieves settings for a specific union by ID (kept for compatibility).
    """
    union = db.query(Union).filter(Union.id == id).first()
    if not union:
        raise ObjectNotFoundError(message="Union not found.")
    return union


@router.patch("/{id}/settings", response_model=UnionResponseSchema)
def update_union_settings(
    id: uuid.UUID,
    payload: UnionSettingsUpdate,
    db: Session = Depends(get_db),
    current_user: User = Depends(deps.get_current_active_user)
) -> Any:
    """
    Updates settings for a specific union by ID (kept for compatibility).
    """
    if current_user.role not in [Role.SUPER_ADMIN, Role.UNION_ADMIN]:
        raise PermissionDeniedError(message="Administrative permissions required to update union settings.")

    union = db.query(Union).filter(Union.id == id).first()
    if not union:
        raise ObjectNotFoundError(message="Union Parishad not found.")

    if payload.bkash_number is not None:
        union.bkash_number = payload.bkash_number
    if payload.nagad_number is not None:
        union.nagad_number = payload.nagad_number
    if payload.payment_instructions is not None:
        union.payment_instructions = payload.payment_instructions
    if payload.payment_screenshot_required is not None:
        union.payment_screenshot_required = payload.payment_screenshot_required

    db.commit()
    db.refresh(union)
    return union
