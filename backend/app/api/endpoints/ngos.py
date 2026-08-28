import uuid
from typing import List, Any, Optional
from fastapi import APIRouter, Depends, Query, status
from sqlalchemy.orm import Session
from sqlalchemy import or_

from app.api import deps
from app.db.session import get_db
from app.models.ngo import Ngo
from app.models.user import User
from app.core.permissions import Permission
from app.core.exceptions import ObjectNotFoundError
from app.schemas.ngo import NgoCreate, NgoUpdate, NgoResponse

router = APIRouter()


@router.get("", response_model=List[NgoResponse])
def list_ngos(
    q: Optional[str] = Query(None, description="Search keyword for name or description"),
    category: Optional[str] = Query(None, description="Filter by category"),
    db: Session = Depends(get_db)
) -> Any:
    """
    Retrieves the directory of Non-Governmental Organizations (NGOs).
    Supports keyword search and category filtering. Public access.
    """
    query = db.query(Ngo).filter(Ngo.is_active == True)

    if category:
        query = query.filter(Ngo.category == category)

    if q:
        q_wildcard = f"%{q}%"
        query = query.filter(
            or_(
                Ngo.name_en.ilike(q_wildcard),
                Ngo.name_bn.ilike(q_wildcard),
                Ngo.description_en.ilike(q_wildcard),
                Ngo.description_bn.ilike(q_wildcard)
            )
        )

    return query.order_by(Ngo.name_en.asc()).all()


@router.get("/{id}", response_model=NgoResponse)
def get_ngo(
    id: uuid.UUID,
    db: Session = Depends(get_db)
) -> Any:
    """
    Retrieves a single NGO's details by ID. Public access.
    """
    ngo = db.query(Ngo).filter(Ngo.id == id, Ngo.is_active == True).first()
    if not ngo:
        raise ObjectNotFoundError(
            message="NGO record not found.",
            code="NGO_NOT_FOUND"
        )
    return ngo


@router.post("", response_model=NgoResponse, status_code=status.HTTP_201_CREATED)
def create_ngo(
    payload: NgoCreate,
    db: Session = Depends(get_db),
    current_user: User = Depends(deps.check_permission(Permission.MANAGE_DIRECTORIES))
) -> Any:
    """
    Registers a new NGO in the directory.
    Requires content directory management permission.
    """
    ngo = Ngo(
        name_en=payload.name_en,
        name_bn=payload.name_bn,
        category=payload.category,
        description_en=payload.description_en,
        description_bn=payload.description_bn,
        phone=payload.phone,
        email=payload.email,
        website=payload.website,
        office_address_en=payload.office_address_en,
        office_address_bn=payload.office_address_bn,
        contact_person_en=payload.contact_person_en,
        contact_person_bn=payload.contact_person_bn,
        is_active=payload.is_active
    )
    db.add(ngo)
    db.commit()
    db.refresh(ngo)
    return ngo


@router.patch("/{id}", response_model=NgoResponse)
def update_ngo(
    id: uuid.UUID,
    payload: NgoUpdate,
    db: Session = Depends(get_db),
    current_user: User = Depends(deps.check_permission(Permission.MANAGE_DIRECTORIES))
) -> Any:
    """
    Updates an existing NGO's details.
    Requires content directory management permission.
    """
    ngo = db.query(Ngo).filter(Ngo.id == id).first()
    if not ngo:
        raise ObjectNotFoundError(
            message="NGO record not found.",
            code="NGO_NOT_FOUND"
        )

    update_data = payload.model_dump(exclude_unset=True)
    for field, value in update_data.items():
        setattr(ngo, field, value)

    db.commit()
    db.refresh(ngo)
    return ngo


@router.delete("/{id}", status_code=status.HTTP_204_NO_CONTENT)
def delete_ngo(
    id: uuid.UUID,
    db: Session = Depends(get_db),
    current_user: User = Depends(deps.check_permission(Permission.MANAGE_DIRECTORIES))
) -> None:
    """
    Deletes an NGO record from the directory.
    Requires content directory management permission.
    """
    ngo = db.query(Ngo).filter(Ngo.id == id).first()
    if not ngo:
        raise ObjectNotFoundError(
            message="NGO record not found.",
            code="NGO_NOT_FOUND"
        )
    db.delete(ngo)
    db.commit()
