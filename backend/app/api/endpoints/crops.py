import uuid
from typing import Any
from fastapi import APIRouter, Depends, status, Query, HTTPException, Response
from sqlalchemy.orm import Session
from sqlalchemy import or_

from app.api import deps
from app.db.session import get_db
from app.models.user import User
from app.models.crop import Crop
from app.core.permissions import Role
from app.core.exceptions import PermissionDeniedError
from app.core.errors import ObjectNotFoundError
from app.schemas.crop import CropCreate, CropUpdate, CropResponse

router = APIRouter()

def enforce_manage_crops(user: User) -> None:
    """
    Enforces that only administrators (SuperAdmin, UnionAdmin) or AgricultureOfficers
    are allowed to add/edit/delete crop templates.
    """
    if user.role not in [Role.SUPER_ADMIN, Role.UNION_ADMIN, Role.AGRI_OFFICER]:
        raise PermissionDeniedError(message="You do not have permission to manage agricultural crop information.")

@router.post("", response_model=CropResponse, status_code=status.HTTP_201_CREATED)
def create_crop(
    payload: CropCreate,
    db: Session = Depends(get_db),
    current_user: User = Depends(deps.get_current_active_user)
) -> Any:
    """
    Creates a new crop profile. Restricted to administrators/agri officers.
    """
    enforce_manage_crops(current_user)

    crop = Crop(
        name_en=payload.name_en,
        name_bn=payload.name_bn,
        season_en=payload.season_en,
        season_bn=payload.season_bn,
        sowing_time_en=payload.sowing_time_en,
        sowing_time_bn=payload.sowing_time_bn,
        harvesting_time_en=payload.harvesting_time_en,
        harvesting_time_bn=payload.harvesting_time_bn,
        description_en=payload.description_en,
        description_bn=payload.description_bn,
        guidelines_en=payload.guidelines_en,
        guidelines_bn=payload.guidelines_bn
    )
    db.add(crop)
    db.commit()
    db.refresh(crop)
    return crop

@router.get("", response_model=list[CropResponse])
def get_crops(
    search: str | None = Query(None, description="Search term matching crop name or description"),
    season: str | None = Query(None, description="Filter crops by season (Rabi, Kharif, etc.)"),
    db: Session = Depends(get_db),
    current_user: User = Depends(deps.get_current_active_user)
) -> Any:
    """
    Retrieves all crops. Open to all authenticated users.
    Supports filtering by search query and season.
    """
    query = db.query(Crop)
    if search:
        search_filter = f"%{search}%"
        query = query.filter(
            or_(
                Crop.name_en.ilike(search_filter),
                Crop.name_bn.ilike(search_filter),
                Crop.description_en.ilike(search_filter),
                Crop.description_bn.ilike(search_filter)
            )
        )
    if season:
        query = query.filter(
            or_(
                Crop.season_en.ilike(f"%{season}%"),
                Crop.season_bn.ilike(f"%{season}%")
            )
        )
    return query.order_by(Crop.name_en.asc()).all()

@router.get("/{id}", response_model=CropResponse)
def get_crop(
    id: uuid.UUID,
    db: Session = Depends(get_db),
    current_user: User = Depends(deps.get_current_active_user)
) -> Any:
    """
    Retrieves details of a single crop.
    """
    crop = db.query(Crop).filter(Crop.id == id).first()
    if not crop:
        raise ObjectNotFoundError(message="Crop not found.")
    return crop

@router.put("/{id}", response_model=CropResponse)
def update_crop(
    id: uuid.UUID,
    payload: CropUpdate,
    db: Session = Depends(get_db),
    current_user: User = Depends(deps.get_current_active_user)
) -> Any:
    """
    Updates an existing crop profile. Restricted to administrators/agri officers.
    """
    enforce_manage_crops(current_user)

    crop = db.query(Crop).filter(Crop.id == id).first()
    if not crop:
        raise ObjectNotFoundError(message="Crop not found.")

    crop.name_en = payload.name_en
    crop.name_bn = payload.name_bn
    crop.season_en = payload.season_en
    crop.season_bn = payload.season_bn
    crop.sowing_time_en = payload.sowing_time_en
    crop.sowing_time_bn = payload.sowing_time_bn
    crop.harvesting_time_en = payload.harvesting_time_en
    crop.harvesting_time_bn = payload.harvesting_time_bn
    crop.description_en = payload.description_en
    crop.description_bn = payload.description_bn
    crop.guidelines_en = payload.guidelines_en
    crop.guidelines_bn = payload.guidelines_bn

    db.commit()
    db.refresh(crop)
    return crop

@router.delete("/{id}")
def delete_crop(
    id: uuid.UUID,
    db: Session = Depends(get_db),
    current_user: User = Depends(deps.get_current_active_user)
) -> Response:
    """
    Deletes a crop profile. Restricted to administrators/agri officers.
    """
    enforce_manage_crops(current_user)

    crop = db.query(Crop).filter(Crop.id == id).first()
    if not crop:
        raise ObjectNotFoundError(message="Crop not found.")

    db.delete(crop)
    db.commit()
    return Response(status_code=status.HTTP_204_NO_CONTENT)
