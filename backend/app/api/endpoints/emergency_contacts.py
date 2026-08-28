import uuid
from typing import List, Any, Optional
from fastapi import APIRouter, Depends, Query, status
from sqlalchemy.orm import Session
from sqlalchemy import or_

from app.api import deps
from app.db.session import get_db
from app.models.emergency_contact import EmergencyContact
from app.models.user import User
from app.core.permissions import Permission
from app.core.exceptions import ObjectNotFoundError
from app.schemas.emergency_contact import EmergencyContactCreate, EmergencyContactUpdate, EmergencyContactResponse

router = APIRouter()


@router.get("", response_model=List[EmergencyContactResponse])
def list_contacts(
    q: Optional[str] = Query(None, description="Search keyword for name or phone"),
    category: Optional[str] = Query(None, description="Filter by category"),
    db: Session = Depends(get_db)
) -> Any:
    """
    Retrieves the list of active emergency contacts.
    Supports filtering and search query. Public access.
    """
    query = db.query(EmergencyContact).filter(EmergencyContact.is_active == True)

    if category:
        query = query.filter(EmergencyContact.category == category)

    if q:
        q_wildcard = f"%{q}%"
        query = query.filter(
            or_(
                EmergencyContact.name_en.ilike(q_wildcard),
                EmergencyContact.name_bn.ilike(q_wildcard),
                EmergencyContact.phone.ilike(q_wildcard)
            )
        )

    return query.order_by(EmergencyContact.category.asc(), EmergencyContact.name_en.asc()).all()


@router.post("", response_model=EmergencyContactResponse, status_code=status.HTTP_201_CREATED)
def create_contact(
    payload: EmergencyContactCreate,
    db: Session = Depends(get_db),
    current_user: User = Depends(deps.check_permission(Permission.MANAGE_DIRECTORIES))
) -> Any:
    """
    Creates a new emergency contact.
    Requires directory management permission.
    """
    contact = EmergencyContact(
        name_en=payload.name_en,
        name_bn=payload.name_bn,
        phone=payload.phone,
        category=payload.category,
        is_active=payload.is_active
    )
    db.add(contact)
    db.commit()
    db.refresh(contact)
    return contact


@router.patch("/{id}", response_model=EmergencyContactResponse)
def update_contact(
    id: uuid.UUID,
    payload: EmergencyContactUpdate,
    db: Session = Depends(get_db),
    current_user: User = Depends(deps.check_permission(Permission.MANAGE_DIRECTORIES))
) -> Any:
    """
    Updates an existing emergency contact.
    Requires directory management permission.
    """
    contact = db.query(EmergencyContact).filter(EmergencyContact.id == id).first()
    if not contact:
        raise ObjectNotFoundError(
            message="Emergency contact not found.",
            code="EMERGENCY_CONTACT_NOT_FOUND"
        )

    update_data = payload.model_dump(exclude_unset=True)
    for field, value in update_data.items():
        setattr(contact, field, value)

    db.commit()
    db.refresh(contact)
    return contact


@router.delete("/{id}", status_code=status.HTTP_204_NO_CONTENT)
def delete_contact(
    id: uuid.UUID,
    db: Session = Depends(get_db),
    current_user: User = Depends(deps.check_permission(Permission.MANAGE_DIRECTORIES))
) -> None:
    """
    Deletes an emergency contact.
    Requires directory management permission.
    """
    contact = db.query(EmergencyContact).filter(EmergencyContact.id == id).first()
    if not contact:
        raise ObjectNotFoundError(
            message="Emergency contact not found.",
            code="EMERGENCY_CONTACT_NOT_FOUND"
        )
    db.delete(contact)
    db.commit()
