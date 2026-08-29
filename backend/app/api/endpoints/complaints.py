import uuid
from typing import Any
from fastapi import APIRouter, Depends, status, Path, Query
from sqlalchemy.orm import Session

from app.api import deps
from app.db.session import get_db
from app.models.user import User
from app.models.complaint import Complaint, ComplaintTimeline
from app.services.notification import notification_service
from app.services.audit import record_audit
from app.core.permissions import Role
from app.core.exceptions import PermissionDeniedError, ValidationError
from app.core.errors import ObjectNotFoundError
from app.schemas.complaint import (
    ComplaintCreate,
    ComplaintResponse,
    ComplaintTimelineEntryResponse,
    ComplaintStatusUpdate,
    ComplaintPaginatedResponse,
    ComplaintAssignment
)

router = APIRouter()

STATUS_BN_MAP = {
    "SUBMITTED": "দাখিলকৃত",
    "UNDER_REVIEW": "পর্যালোচনারধীন",
    "ASSIGNED": "নিয়োজিত",
    "IN_PROGRESS": "চলমান",
    "RESOLVED": "সমাধানকৃত",
    "CLOSED": "বন্ধ",
    "REJECTED": "বাতিলকৃত"
}


@router.post("", response_model=ComplaintResponse, status_code=status.HTTP_201_CREATED)
def create_complaint(
    payload: ComplaintCreate,
    db: Session = Depends(get_db),
    current_user: User = Depends(deps.get_current_active_user)
) -> Any:
    """
    Submits a new citizen complaint/grievance to the Union, and initializes its tracking timeline.
    """
    complaint = Complaint(
        citizen_id=current_user.id,
        title=payload.title,
        description=payload.description,
        category=payload.category,
        location=payload.location,
        ward_number=payload.ward_number,
        media_url=payload.media_url,
        is_anonymous=payload.is_anonymous,
        priority=payload.priority,
        status="SUBMITTED"  # Defaults to SUBMITTED initially
    )
    db.add(complaint)
    db.commit()
    db.refresh(complaint)

    # Initialize complaint tracking timeline
    timeline_entry = ComplaintTimeline(
        complaint_id=complaint.id,
        status="SUBMITTED",
        notes="Complaint submitted successfully.",
        actor_id=current_user.id
    )
    db.add(timeline_entry)
    db.commit()

    return complaint


@router.get("/my-complaints", response_model=list[ComplaintResponse])
def get_my_complaints(
    db: Session = Depends(get_db),
    current_user: User = Depends(deps.get_current_active_user)
) -> Any:
    """
    Retrieves the list of complaints filed by the current citizen.
    """
    complaints = db.query(Complaint).filter(
        Complaint.citizen_id == current_user.id
    ).order_by(Complaint.created_at.desc()).all()
    return complaints


@router.post("/{complaint_id}/status", response_model=ComplaintResponse)
def update_complaint_status(
    payload: ComplaintStatusUpdate,
    complaint_id: uuid.UUID = Path(...),
    db: Session = Depends(get_db),
    current_user: User = Depends(deps.get_current_active_user)
) -> Any:
    """
    Updates the status of a complaint and appends a transition record to the tracking timeline.
    Restricted to Admins and Moderators.
    """
    # Enforce RBAC
    if current_user.role not in [Role.SUPER_ADMIN, Role.UNION_ADMIN, Role.MODERATOR]:
        raise PermissionDeniedError(message="Administrative or moderator permissions required.")

    complaint = db.query(Complaint).filter(Complaint.id == complaint_id).first()
    if not complaint:
        raise ObjectNotFoundError(message="Target complaint not found.")

    # No union isolation checks required in single-union mode

    # Prevent invalid state transitions
    VALID_TRANSITIONS = {
        "SUBMITTED": ["UNDER_REVIEW", "ASSIGNED", "REJECTED"],
        "UNDER_REVIEW": ["ASSIGNED", "IN_PROGRESS", "REJECTED"],
        "ASSIGNED": ["IN_PROGRESS", "RESOLVED", "REJECTED"],
        "IN_PROGRESS": ["RESOLVED", "REJECTED"],
        "RESOLVED": ["CLOSED"],
        "CLOSED": [],
        "REJECTED": [],
    }

    if payload.status not in VALID_TRANSITIONS.get(complaint.status, []):
        raise ValidationError(message=f"Invalid status transition from '{complaint.status}' to '{payload.status}'.")

    # Update complaint status
    previous_status = complaint.status
    complaint.status = payload.status
    db.add(complaint)

    # Log status update to timeline
    timeline_entry = ComplaintTimeline(
        complaint_id=complaint.id,
        status=payload.status,
        notes=payload.notes,
        actor_id=current_user.id
    )
    db.add(timeline_entry)

    # Send Notification to Citizen
    if complaint.citizen_id:
        status_bn = STATUS_BN_MAP.get(payload.status, payload.status)
        notification_service.create_notification(
            db=db,
            user_id=complaint.citizen_id,
            message_en=f"Your complaint status has been updated to '{payload.status}'.",
            message_bn=f"আপনার অভিযোগের স্থিতি পরিবর্তন করে '{status_bn}' করা হয়েছে।",
            redirect_url=f"/my-portal?tab=complaints&complaint_id={complaint.id}"
        )

    record_audit(db, current_user, "COMPLAINT_STATUS_CHANGED", "Complaint", complaint.id, {"old_status": previous_status, "new_status": payload.status, "notes": payload.notes})
    db.commit()
    db.refresh(complaint)
    return complaint


@router.get("/{complaint_id}/timeline", response_model=list[ComplaintTimelineEntryResponse])
def get_complaint_timeline(
    complaint_id: uuid.UUID = Path(...),
    db: Session = Depends(get_db),
    current_user: User = Depends(deps.get_current_active_user)
) -> Any:
    """
    Retrieves the chronological tracking timeline entries for a specific complaint.
    Enforces Union boundary isolation.
    """
    complaint = db.query(Complaint).filter(Complaint.id == complaint_id).first()
    if not complaint:
        raise ObjectNotFoundError(message="Target complaint not found.")

    # No union isolation checks required in single-union mode

    timeline_entries = db.query(ComplaintTimeline).filter(
        ComplaintTimeline.complaint_id == complaint_id
    ).order_by(ComplaintTimeline.created_at.asc()).all()

    return timeline_entries


@router.get("", response_model=ComplaintPaginatedResponse)
def list_complaints(
    page: int = Query(1, ge=1),
    limit: int = Query(10, ge=1),
    search: str | None = Query(None, description="Search term matching title or description"),
    status: str | None = Query(None, description="Filter by status"),
    priority: str | None = Query(None, description="Filter by priority"),
    ward_number: int | None = Query(None, ge=1, le=9, description="Filter by ward number"),
    db: Session = Depends(get_db),
    current_user: User = Depends(deps.get_current_active_user)
) -> Any:
    """
    Retrieves a paginated list of complaints inside the admin/moderator's Union.
    Supports search, filtering, status, priority, and ward_number constraints.
    """
    # Enforce RBAC
    if current_user.role not in [Role.SUPER_ADMIN, Role.UNION_ADMIN, Role.MODERATOR]:
        raise PermissionDeniedError(message="Administrative or moderator permissions required.")

    query = db.query(Complaint)

    # No union isolation checks required in single-union mode

    # Apply search filter
    if search:
        search_pattern = f"%{search}%"
        query = query.filter(
            Complaint.title.ilike(search_pattern) | Complaint.description.ilike(search_pattern)
        )

    # Apply status filter
    if status:
        query = query.filter(Complaint.status == status)

    # Apply priority filter
    if priority:
        query = query.filter(Complaint.priority == priority)

    # Apply ward_number filter
    if ward_number is not None:
        query = query.filter(Complaint.ward_number == ward_number)

    # Order by creation date descending
    query = query.order_by(Complaint.created_at.desc())

    total = query.count()
    items = query.offset((page - 1) * limit).limit(limit).all()

    import math
    pages = math.ceil(total / limit) if total > 0 else 1

    return {
        "items": items,
        "total": total,
        "page": page,
        "limit": limit,
        "pages": pages
    }

@router.post("/{complaint_id}/assign", response_model=ComplaintResponse)
def assign_complaint_officer(
    payload: ComplaintAssignment,
    complaint_id: uuid.UUID = Path(...),
    db: Session = Depends(get_db),
    current_user: User = Depends(deps.get_current_active_user)
) -> Any:
    """
    Assigns an officer to investigate/resolve a complaint.
    Restricted to Admins and Moderators.
    """
    # Enforce RBAC
    if current_user.role not in [Role.SUPER_ADMIN, Role.UNION_ADMIN, Role.MODERATOR]:
        raise PermissionDeniedError(message="Administrative or moderator permissions required.")

    complaint = db.query(Complaint).filter(Complaint.id == complaint_id).first()
    if not complaint:
        raise ObjectNotFoundError(message="Target complaint not found.")

    # No union isolation checks required in single-union mode

    officer = None
    if payload.officer_id is not None:
        officer = db.query(User).filter(User.id == payload.officer_id).first()
        if not officer:
            raise ObjectNotFoundError(message="Assigned officer not found.")
        
        # No union isolation checks required in single-union mode
        
        # Validate that the assigned user has an officer/moderator/admin role (not a normal citizen)
        if officer.role == Role.CITIZEN:
            raise PermissionDeniedError(message="Cannot assign complaints to a citizen.")

    # Update assigned officer
    complaint.assigned_officer_id = payload.officer_id
    record_audit(db, current_user, "COMPLAINT_ASSIGNED", "Complaint", complaint.id, {"officer_id": str(payload.officer_id) if payload.officer_id else None})

    # If complaint was in SUBMITTED or UNDER_REVIEW status, auto-transition to ASSIGNED when assigned
    prev_status = complaint.status
    if payload.officer_id is not None and complaint.status in ["SUBMITTED", "UNDER_REVIEW"]:
        complaint.status = "ASSIGNED"

    db.add(complaint)

    # Log assignment to timeline
    officer_name = officer.profile.full_name_en if (officer and officer.profile) else (officer.phone if officer else "None")
    officer_name_bn = officer.profile.full_name_bn if (officer and officer.profile) else (officer.phone if officer else "কেউ নয়")
    
    notes = f"Assigned to {officer_name}." if officer else "Unassigned officer."
    if prev_status != complaint.status:
        notes += f" Status auto-transitioned from '{prev_status}' to '{complaint.status}'."

    timeline_entry = ComplaintTimeline(
        complaint_id=complaint.id,
        status=complaint.status,
        notes=notes,
        actor_id=current_user.id
    )
    db.add(timeline_entry)

    # Send Notification to Officer
    if officer:
        notification_service.create_notification(
            db=db,
            user_id=officer.id,
            message_en=f"You have been assigned to complaint '{complaint.title}'.",
            message_bn=f"আপনাকে '{complaint.title}' অভিযোগটিতে নিয়োজিত করা হয়েছে।",
            redirect_url=f"/admin/complaints?complaint_id={complaint.id}"
        )

    # Send Notification to Citizen
    if complaint.citizen_id:
        notification_service.create_notification(
            db=db,
            user_id=complaint.citizen_id,
            message_en=f"Officer {officer_name} has been assigned to your complaint.",
            message_bn=f"আপনার অভিযোগটির জন্য কর্মকর্তা {officer_name_bn} নিয়োজিত হয়েছেন।",
            redirect_url=f"/my-portal?tab=complaints&complaint_id={complaint.id}"
        )

    db.commit()
    db.refresh(complaint)
    return complaint
