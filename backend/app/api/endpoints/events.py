import uuid
from typing import List, Any, Optional
from datetime import datetime
from fastapi import APIRouter, Depends, Query, status, HTTPException
from sqlalchemy.orm import Session
from sqlalchemy import func

from app.api import deps
from app.db.session import get_db
from app.models.event import Event, EventRegistration
from app.models.user import User
from app.core.permissions import Permission
from app.core.exceptions import ObjectNotFoundError, ValidationError
from app.services.notification import notification_service
from app.schemas.event import (
    EventCreate, EventUpdate, EventResponse, 
    EventResponseWithRegistrations, EventRegistrationResponse
)

router = APIRouter()


@router.get("", response_model=List[EventResponse])
def list_events(
    db: Session = Depends(get_db),
    current_user: Optional[User] = Depends(deps.get_current_user_optional)
) -> Any:
    """
    Lists all active events. If an authenticated user is calling,
    annotates each event with 'is_registered_by_me'. Public access.
    """
    events = db.query(Event).filter(Event.is_active == True).order_by(Event.event_date.asc()).all()
    
    # Pre-map registrations
    results = []
    for event in events:
        reg_count = db.query(func.count(EventRegistration.id)).filter(
            EventRegistration.event_id == event.id
        ).scalar()
        
        is_registered = False
        if current_user:
            is_registered = db.query(EventRegistration).filter(
                EventRegistration.event_id == event.id,
                EventRegistration.user_id == current_user.id
            ).first() is not None

        response_data = EventResponse.model_validate(event)
        response_data.registration_count = reg_count
        response_data.is_registered_by_me = is_registered
        results.append(response_data)

    return results


@router.get("/{id}", response_model=EventResponseWithRegistrations)
def get_event(
    id: uuid.UUID,
    db: Session = Depends(get_db),
    current_user: Optional[User] = Depends(deps.get_current_user_optional)
) -> Any:
    """
    Retrieves detailed event profile by ID. If user is privileged (Admin/ContentManager),
    includes list of registered citizens.
    """
    event = db.query(Event).filter(Event.id == id).first()
    if not event:
        raise ObjectNotFoundError(
            message="Event record not found.",
            code="EVENT_NOT_FOUND"
        )

    reg_count = db.query(func.count(EventRegistration.id)).filter(
        EventRegistration.event_id == event.id
    ).scalar()

    is_registered = False
    if current_user:
        is_registered = db.query(EventRegistration).filter(
            EventRegistration.event_id == event.id,
            EventRegistration.user_id == current_user.id
        ).first() is not None

    # Load registrations if admin/content manager
    registrations_list = []
    if current_user and current_user.role in ["SuperAdmin", "UnionAdmin", "ContentManager"]:
        registrations = db.query(EventRegistration).filter(
            EventRegistration.event_id == event.id
        ).order_by(EventRegistration.registered_at.desc()).all()
        registrations_list = registrations

    response_data = EventResponseWithRegistrations.model_validate(event)
    response_data.registration_count = reg_count
    response_data.is_registered_by_me = is_registered
    response_data.registrations = registrations_list
    return response_data


@router.post("", response_model=EventResponse, status_code=status.HTTP_201_CREATED)
def create_event(
    payload: EventCreate,
    db: Session = Depends(get_db),
    current_user: User = Depends(deps.check_permission(Permission.MANAGE_DIRECTORIES))
) -> Any:
    """
    Registers a new public event in the Parishad.
    Requires directory/content management permissions.
    """
    # Event date should not be in the past
    if payload.event_date < datetime.now(payload.event_date.tzinfo):
        raise ValidationError(
            message="Event scheduled date/time cannot be in the past.",
            code="INVALID_EVENT_DATE"
        )

    event = Event(
        title_en=payload.title_en,
        title_bn=payload.title_bn,
        description_en=payload.description_en,
        description_bn=payload.description_bn,
        event_date=payload.event_date,
        location_en=payload.location_en,
        location_bn=payload.location_bn,
        max_participants=payload.max_participants,
        is_active=payload.is_active
    )
    db.add(event)
    db.commit()
    db.refresh(event)
    return event


@router.patch("/{id}", response_model=EventResponse)
def update_event(
    id: uuid.UUID,
    payload: EventUpdate,
    db: Session = Depends(get_db),
    current_user: User = Depends(deps.check_permission(Permission.MANAGE_DIRECTORIES))
) -> Any:
    """
    Updates an event's schedule, location, or descriptions.
    Requires directory/content management permissions.
    """
    event = db.query(Event).filter(Event.id == id).first()
    if not event:
        raise ObjectNotFoundError(
            message="Event record not found.",
            code="EVENT_NOT_FOUND"
        )

    if payload.event_date and payload.event_date < datetime.now(payload.event_date.tzinfo):
        raise ValidationError(
            message="Event scheduled date/time cannot be in the past.",
            code="INVALID_EVENT_DATE"
        )

    update_data = payload.model_dump(exclude_unset=True)
    for field, value in update_data.items():
        setattr(event, field, value)

    db.commit()
    db.refresh(event)
    return event


@router.delete("/{id}", status_code=status.HTTP_204_NO_CONTENT)
def delete_event(
    id: uuid.UUID,
    db: Session = Depends(get_db),
    current_user: User = Depends(deps.check_permission(Permission.MANAGE_DIRECTORIES))
) -> None:
    """
    Deletes an event profile and cancels all associated registrations.
    Requires directory/content management permissions.
    """
    event = db.query(Event).filter(Event.id == id).first()
    if not event:
        raise ObjectNotFoundError(
            message="Event record not found.",
            code="EVENT_NOT_FOUND"
        )
    db.delete(event)
    db.commit()


@router.post("/{id}/register", response_model=EventRegistrationResponse, status_code=status.HTTP_201_CREATED)
def register_for_event(
    id: uuid.UUID,
    db: Session = Depends(get_db),
    current_user: User = Depends(deps.get_current_active_user)
) -> Any:
    """
    Registers the authenticated user/citizen for an event.
    Verifies capacity limits and double registration.
    Sends database notification reminder.
    """
    event = db.query(Event).filter(Event.id == id, Event.is_active == True).first()
    if not event:
        raise ObjectNotFoundError(
            message="Event not found or is no longer active.",
            code="EVENT_NOT_FOUND"
        )

    # Check if event has already occurred
    if event.event_date < datetime.now(event.event_date.tzinfo):
        raise ValidationError(
            message="Cannot register for an event that has already occurred.",
            code="EVENT_ALREADY_PAST"
        )

    # Check double registration
    existing_reg = db.query(EventRegistration).filter(
        EventRegistration.event_id == id,
        EventRegistration.user_id == current_user.id
    ).first()
    if existing_reg:
        raise ValidationError(
            message="You are already registered for this event.",
            code="ALREADY_REGISTERED"
        )

    # Check capacity limit
    if event.max_participants:
        reg_count = db.query(func.count(EventRegistration.id)).filter(
            EventRegistration.event_id == id
        ).scalar()
        if reg_count >= event.max_participants:
            raise ValidationError(
                message="Registration limit reached for this event.",
                code="CAPACITY_LIMIT_REACHED"
            )

    # Create registration
    registration = EventRegistration(
        event_id=id,
        user_id=current_user.id
    )
    db.add(registration)
    db.commit()
    db.refresh(registration)

    # Create event reminder notification
    event_time_str = event.event_date.strftime("%I:%M %p, %b %d")
    notification_service.create_notification(
        db=db,
        user_id=current_user.id,
        message_en=f"Event registration confirmed: '{event.title_en}' is scheduled at {event_time_str} at {event.location_en}.",
        message_bn=f"ইভেন্ট নিবন্ধন নিশ্চিত করা হয়েছে: '{event.title_bn}' ইভেন্টটি {event_time_str} এ {event.location_bn} এ অনুষ্ঠিত হবে।",
        redirect_url="/my-portal"
    )

    return registration


@router.delete("/{id}/register", status_code=status.HTTP_204_NO_CONTENT)
def cancel_event_registration(
    id: uuid.UUID,
    db: Session = Depends(get_db),
    current_user: User = Depends(deps.get_current_active_user)
) -> None:
    """
    Cancels the user's registration for the event.
    """
    registration = db.query(EventRegistration).filter(
        EventRegistration.event_id == id,
        EventRegistration.user_id == current_user.id
    ).first()
    if not registration:
        raise ObjectNotFoundError(
            message="Event registration record not found.",
            code="REGISTRATION_NOT_FOUND"
        )
    db.delete(registration)
    db.commit()


@router.get("/{id}/registrations", response_model=List[EventRegistrationResponse])
def list_event_registrations(
    id: uuid.UUID,
    db: Session = Depends(get_db),
    current_user: User = Depends(deps.check_permission(Permission.MANAGE_DIRECTORIES))
) -> Any:
    """
    Lists all citizens registered for an event.
    Requires directory/content management permissions.
    """
    event = db.query(Event).filter(Event.id == id).first()
    if not event:
        raise ObjectNotFoundError(
            message="Event record not found.",
            code="EVENT_NOT_FOUND"
        )

    return db.query(EventRegistration).filter(
        EventRegistration.event_id == id
    ).order_by(EventRegistration.registered_at.desc()).all()
