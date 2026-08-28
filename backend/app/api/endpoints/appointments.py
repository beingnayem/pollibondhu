import uuid
from datetime import date, time, datetime, timedelta
from typing import Any, List

from fastapi import APIRouter, Depends, Query, status, HTTPException
from sqlalchemy.orm import Session
from sqlalchemy.exc import IntegrityError

from app.api import deps
from app.db.session import get_db
from app.models.user import User
from app.models.profile import Profile
from app.models.appointment import Appointment, OfficerAvailability
from app.core.permissions import Role
from app.core.exceptions import (
    ObjectNotFoundError,
    ValidationError,
    PermissionDeniedError,
)
from app.schemas.appointment import (
    OfficerAvailabilityUpsert,
    OfficerAvailabilityResponse,
    OfficerSummary,
    SlotResponse,
    AppointmentCreate,
    AppointmentStatusUpdate,
    AppointmentNotesUpdate,
    AppointmentResponse,
)
from app.services.notification import notification_service

router = APIRouter()

# ── Permission helpers ────────────────────────────────────────────────────────

def require_agri_manage(user: User) -> None:
    if user.role not in [Role.SUPER_ADMIN, Role.UNION_ADMIN, Role.AGRI_OFFICER]:
        raise PermissionDeniedError("Only Agriculture Officers or Admins can manage appointments.")


def require_citizen(user: User) -> None:
    if user.role != Role.CITIZEN:
        raise PermissionDeniedError("Only citizens can book appointments.")


def require_admin(user: User) -> None:
    if user.role not in [Role.SUPER_ADMIN, Role.UNION_ADMIN]:
        raise PermissionDeniedError("Administrator access required.")


# ── Slot computation helper ───────────────────────────────────────────────────

def compute_slots(availability: OfficerAvailability, booked_starts: set) -> List[SlotResponse]:
    """
    Generates all time slots within an availability window, marking each as
    available or already booked.
    """
    slots: List[SlotResponse] = []
    duration = timedelta(minutes=availability.slot_duration_minutes)

    # Convert time to datetime for arithmetic
    base = datetime(2000, 1, 1)
    cursor = datetime.combine(base.date(), availability.start_time)
    end_dt = datetime.combine(base.date(), availability.end_time)

    while cursor + duration <= end_dt:
        slot_start = cursor.time()
        slot_end = (cursor + duration).time()
        slots.append(SlotResponse(
            time_slot_start=slot_start,
            time_slot_end=slot_end,
            is_available=(slot_start not in booked_starts)
        ))
        cursor += duration

    return slots


def build_officer_summary(user: User) -> OfficerSummary:
    profile = user.profile
    return OfficerSummary(
        id=user.id,
        phone=user.phone,
        full_name_en=profile.full_name_en if profile else user.phone,
        full_name_bn=profile.full_name_bn if profile else user.phone,
        has_availability=bool(user.availability_slots)
    )


def build_citizen_summary(user: User):
    from app.schemas.appointment import CitizenSummary
    profile = user.profile
    return CitizenSummary(
        id=user.id,
        phone=user.phone,
        full_name_en=profile.full_name_en if profile else user.phone,
        full_name_bn=profile.full_name_bn if profile else user.phone,
    )


def build_appointment_response(appt: Appointment) -> AppointmentResponse:
    return AppointmentResponse(
        id=appt.id,
        appointment_date=appt.appointment_date,
        time_slot_start=appt.time_slot_start,
        time_slot_end=appt.time_slot_end,
        topic=appt.topic,
        citizen_notes=appt.citizen_notes,
        officer_notes=appt.officer_notes,
        status=appt.status,
        created_at=appt.created_at.isoformat(),
        officer=build_officer_summary(appt.officer) if appt.officer else None,
        citizen=build_citizen_summary(appt.citizen) if appt.citizen else None,
    )


# ═══════════════════════════════════════════════════════════════════════════
#  OFFICER LISTING & AVAILABILITY
# ═══════════════════════════════════════════════════════════════════════════

@router.get("/officers", response_model=List[OfficerSummary])
def list_officers(
    db: Session = Depends(get_db),
    current_user: User = Depends(deps.get_current_active_user)
) -> Any:
    """
    Lists all Agriculture Officers. Open to all authenticated users.
    """
    officers = db.query(User).filter(User.role == Role.AGRI_OFFICER).all()
    return [build_officer_summary(o) for o in officers]


@router.get("/officers/{officer_id}/availability", response_model=List[OfficerAvailabilityResponse])
def get_officer_availability(
    officer_id: uuid.UUID,
    db: Session = Depends(get_db),
    current_user: User = Depends(deps.get_current_active_user)
) -> Any:
    """
    Returns the weekly availability schedule for a specific officer.
    """
    officer = db.query(User).filter(User.id == officer_id, User.role == Role.AGRI_OFFICER).first()
    if not officer:
        raise ObjectNotFoundError("Agriculture Officer not found.")

    rows = (
        db.query(OfficerAvailability)
        .filter(OfficerAvailability.officer_id == officer_id)
        .order_by(OfficerAvailability.day_of_week.asc())
        .all()
    )
    return [OfficerAvailabilityResponse.from_orm_with_label(r) for r in rows]


@router.put("/officers/{officer_id}/availability", response_model=List[OfficerAvailabilityResponse])
def upsert_officer_availability(
    officer_id: uuid.UUID,
    payload: List[OfficerAvailabilityUpsert],
    db: Session = Depends(get_db),
    current_user: User = Depends(deps.get_current_active_user)
) -> Any:
    """
    Replaces the full weekly availability schedule for the target officer.
    Allowed: the officer themselves, UnionAdmin, SuperAdmin.
    """
    # Must be manage-slots capable
    require_agri_manage(current_user)

    # AgriOfficer can only set their own schedule
    if current_user.role == Role.AGRI_OFFICER and current_user.id != officer_id:
        raise PermissionDeniedError("You can only manage your own availability schedule.")

    officer = db.query(User).filter(User.id == officer_id, User.role == Role.AGRI_OFFICER).first()
    if not officer:
        raise ObjectNotFoundError("Agriculture Officer not found.")

    # Delete existing rows and replace
    db.query(OfficerAvailability).filter(OfficerAvailability.officer_id == officer_id).delete()

    new_rows = []
    for item in payload:
        row = OfficerAvailability(
            officer_id=officer_id,
            day_of_week=item.day_of_week,
            start_time=item.start_time,
            end_time=item.end_time,
            slot_duration_minutes=item.slot_duration_minutes,
            is_active=item.is_active
        )
        db.add(row)
        new_rows.append(row)

    db.commit()
    for row in new_rows:
        db.refresh(row)

    return [OfficerAvailabilityResponse.from_orm_with_label(r) for r in new_rows]


@router.get("/officers/{officer_id}/slots", response_model=List[SlotResponse])
def get_available_slots(
    officer_id: uuid.UUID,
    date: date = Query(..., description="Date in YYYY-MM-DD format"),
    db: Session = Depends(get_db),
    current_user: User = Depends(deps.get_current_active_user)
) -> Any:
    """
    Returns the list of time slots for a given officer + date, marking each
    as available or already booked. Excludes past slots on today's date.
    """
    officer = db.query(User).filter(User.id == officer_id, User.role == Role.AGRI_OFFICER).first()
    if not officer:
        raise ObjectNotFoundError("Agriculture Officer not found.")

    # date.weekday() returns 0=Monday … 6=Sunday
    weekday = date.weekday()
    if weekday == 6:
        return []  # Sunday — no working slots

    availability = (
        db.query(OfficerAvailability)
        .filter(
            OfficerAvailability.officer_id == officer_id,
            OfficerAvailability.day_of_week == weekday,
            OfficerAvailability.is_active == True
        )
        .first()
    )
    if not availability:
        return []  # No schedule for this weekday

    # Collect already-booked slot starts for this officer+date
    booked = (
        db.query(Appointment.time_slot_start)
        .filter(
            Appointment.officer_id == officer_id,
            Appointment.appointment_date == date,
            Appointment.status.in_(["PENDING", "CONFIRMED"])
        )
        .all()
    )
    booked_starts = {row.time_slot_start for row in booked}

    slots = compute_slots(availability, booked_starts)

    # If today, remove slots whose start time has already passed
    if date == datetime.now().date():
        now_time = datetime.now().time()
        slots = [s for s in slots if s.time_slot_start > now_time]

    return slots


# ═══════════════════════════════════════════════════════════════════════════
#  CITIZEN BOOKING
# ═══════════════════════════════════════════════════════════════════════════

@router.post("", response_model=AppointmentResponse, status_code=status.HTTP_201_CREATED)
def book_appointment(
    payload: AppointmentCreate,
    db: Session = Depends(get_db),
    current_user: User = Depends(deps.get_current_active_user)
) -> Any:
    """
    Book an appointment with an Agriculture Officer.
    Validates: future date, working weekday, availability window, slot alignment, no double-booking.
    """
    require_citizen(current_user)

    today = datetime.now().date()

    # 1. Reject past dates
    if payload.appointment_date < today:
        raise ValidationError("Appointment date must be in the future.")

    # 2. Reject same-day if time has already passed (handled by slot endpoint but double-check)
    # 3. Reject Sundays (weekday==6)
    weekday = payload.appointment_date.weekday()
    if weekday == 6:
        raise ValidationError("Appointments cannot be scheduled on Sundays.")

    # 4. Officer must exist
    officer = db.query(User).filter(
        User.id == payload.officer_id,
        User.role == Role.AGRI_OFFICER,
        User.is_blocked == False
    ).first()
    if not officer:
        raise ObjectNotFoundError("Agriculture Officer not found or is unavailable.")

    # 5. Officer must have availability on this weekday
    availability = db.query(OfficerAvailability).filter(
        OfficerAvailability.officer_id == payload.officer_id,
        OfficerAvailability.day_of_week == weekday,
        OfficerAvailability.is_active == True
    ).first()
    if not availability:
        raise ValidationError("The officer is not available on the selected day.")

    slot_start = payload.time_slot_start
    duration = timedelta(minutes=availability.slot_duration_minutes)

    # 6. Slot must be within working hours
    if slot_start < availability.start_time or slot_start >= availability.end_time:
        raise ValidationError(
            f"Selected time is outside working hours "
            f"({availability.start_time.strftime('%H:%M')}–{availability.end_time.strftime('%H:%M')})."
        )

    # 7. Slot must align to slot_duration_minutes boundary from start_time
    base = datetime(2000, 1, 1)
    cursor = datetime.combine(base.date(), availability.start_time)
    slot_start_dt = datetime.combine(base.date(), slot_start)
    delta_minutes = (slot_start_dt - cursor).total_seconds() / 60
    if delta_minutes % availability.slot_duration_minutes != 0:
        raise ValidationError(
            f"Time slot must align to {availability.slot_duration_minutes}-minute intervals."
        )

    # 8. Compute slot end
    slot_end = (slot_start_dt + duration).time()

    # 9. Prevent double booking (application-level — DB constraint is the second guard)
    existing = db.query(Appointment).filter(
        Appointment.officer_id == payload.officer_id,
        Appointment.appointment_date == payload.appointment_date,
        Appointment.time_slot_start == slot_start,
        Appointment.status.in_(["PENDING", "CONFIRMED"])
    ).first()
    if existing:
        raise ValidationError("This time slot is already booked. Please choose another.")

    # 10. Prevent the same citizen from double-booking the same officer on the same day
    citizen_clash = db.query(Appointment).filter(
        Appointment.officer_id == payload.officer_id,
        Appointment.citizen_id == current_user.id,
        Appointment.appointment_date == payload.appointment_date,
        Appointment.status.in_(["PENDING", "CONFIRMED"])
    ).first()
    if citizen_clash:
        raise ValidationError("You already have an appointment with this officer on the selected date.")

    # Create appointment
    try:
        appt = Appointment(
            officer_id=payload.officer_id,
            citizen_id=current_user.id,
            appointment_date=payload.appointment_date,
            time_slot_start=slot_start,
            time_slot_end=slot_end,
            topic=payload.topic,
            citizen_notes=payload.citizen_notes,
            status="PENDING"
        )
        db.add(appt)
        db.commit()
        db.refresh(appt)
    except IntegrityError:
        db.rollback()
        raise ValidationError("This time slot was just taken. Please choose another slot.")

    # Notify citizen
    notification_service.create_notification(
        db,
        user_id=current_user.id,
        message_en=f"Your appointment with {officer.profile.full_name_en if officer.profile else 'the officer'} on {payload.appointment_date} at {slot_start.strftime('%H:%M')} is pending confirmation.",
        message_bn=f"{payload.appointment_date} তারিখে {slot_start.strftime('%H:%M')} এ আপনার অ্যাপয়েন্টমেন্ট অনুমোদনের অপেক্ষায় আছে।",
        redirect_url="/my-portal"
    )

    # Notify officer
    notification_service.create_notification(
        db,
        user_id=payload.officer_id,
        message_en=f"New appointment booking: {current_user.profile.full_name_en if current_user.profile else current_user.phone} on {payload.appointment_date} at {slot_start.strftime('%H:%M')} — Topic: {payload.topic}",
        message_bn=f"নতুন অ্যাপয়েন্টমেন্ট: {payload.appointment_date} তারিখে {slot_start.strftime('%H:%M')} এ।",
        redirect_url="/admin/appointments"
    )

    return build_appointment_response(appt)


@router.get("/my", response_model=List[AppointmentResponse])
def get_my_appointments(
    status_filter: str | None = Query(None, alias="status"),
    db: Session = Depends(get_db),
    current_user: User = Depends(deps.get_current_active_user)
) -> Any:
    """
    Returns the current citizen's appointments, sorted latest first.
    """
    require_citizen(current_user)

    q = db.query(Appointment).filter(Appointment.citizen_id == current_user.id)
    if status_filter:
        q = q.filter(Appointment.status == status_filter.upper())
    appts = q.order_by(Appointment.appointment_date.desc(), Appointment.time_slot_start.asc()).all()
    return [build_appointment_response(a) for a in appts]


@router.delete("/{appointment_id}", status_code=status.HTTP_204_NO_CONTENT)
def cancel_appointment(
    appointment_id: uuid.UUID,
    db: Session = Depends(get_db),
    current_user: User = Depends(deps.get_current_active_user)
) -> None:
    """
    Citizens cancel their own appointment (only if PENDING or CONFIRMED and at least 1h ahead).
    """
    require_citizen(current_user)

    appt = db.query(Appointment).filter(
        Appointment.id == appointment_id,
        Appointment.citizen_id == current_user.id
    ).first()
    if not appt:
        raise ObjectNotFoundError("Appointment not found.")

    if appt.status not in ("PENDING", "CONFIRMED"):
        raise ValidationError("Only pending or confirmed appointments can be cancelled.")

    # Enforce 1-hour advance cancellation window
    appt_datetime = datetime.combine(appt.appointment_date, appt.time_slot_start)
    if appt_datetime - datetime.now() < timedelta(hours=1):
        raise ValidationError("Appointments cannot be cancelled less than 1 hour before the scheduled time.")

    appt.status = "CANCELLED"
    db.commit()

    # Notify officer
    if appt.officer_id:
        notification_service.create_notification(
            db,
            user_id=appt.officer_id,
            message_en=f"Appointment on {appt.appointment_date} at {appt.time_slot_start.strftime('%H:%M')} has been cancelled by the citizen.",
            message_bn=f"{appt.appointment_date} তারিখে {appt.time_slot_start.strftime('%H:%M')} এর অ্যাপয়েন্টমেন্ট নাগরিক বাতিল করেছেন।",
            redirect_url="/admin/appointments"
        )


# ═══════════════════════════════════════════════════════════════════════════
#  OFFICER / ADMIN MANAGEMENT
# ═══════════════════════════════════════════════════════════════════════════

@router.get("/officer-queue", response_model=List[AppointmentResponse])
def get_officer_queue(
    status_filter: str | None = Query(None, alias="status"),
    db: Session = Depends(get_db),
    current_user: User = Depends(deps.get_current_active_user)
) -> Any:
    """
    Returns appointments assigned to the current AgricultureOfficer.
    Admins see all appointments.
    """
    require_agri_manage(current_user)

    q = db.query(Appointment)

    # AgriOfficer sees only their own; Admins see all
    if current_user.role == Role.AGRI_OFFICER:
        q = q.filter(Appointment.officer_id == current_user.id)

    if status_filter:
        q = q.filter(Appointment.status == status_filter.upper())

    appts = q.order_by(Appointment.appointment_date.asc(), Appointment.time_slot_start.asc()).all()
    return [build_appointment_response(a) for a in appts]


@router.patch("/{appointment_id}/status", response_model=AppointmentResponse)
def update_appointment_status(
    appointment_id: uuid.UUID,
    payload: AppointmentStatusUpdate,
    db: Session = Depends(get_db),
    current_user: User = Depends(deps.get_current_active_user)
) -> Any:
    """
    Officer confirms, completes, or marks an appointment as no-show.
    Admin can also cancel.
    """
    require_agri_manage(current_user)

    appt = db.query(Appointment).filter(Appointment.id == appointment_id).first()
    if not appt:
        raise ObjectNotFoundError("Appointment not found.")

    # AgriOfficer can only update their own appointments
    if current_user.role == Role.AGRI_OFFICER and appt.officer_id != current_user.id:
        raise PermissionDeniedError("You can only manage your own appointments.")

    old_status = appt.status
    appt.status = payload.status
    db.commit()
    db.refresh(appt)

    # Notify citizen on status change
    if appt.citizen_id:
        status_msg_map = {
            "CONFIRMED": (
                f"Your appointment on {appt.appointment_date} at {appt.time_slot_start.strftime('%H:%M')} has been confirmed.",
                f"{appt.appointment_date} তারিখে আপনার অ্যাপয়েন্টমেন্ট নিশ্চিত হয়েছে।"
            ),
            "CANCELLED": (
                f"Your appointment on {appt.appointment_date} at {appt.time_slot_start.strftime('%H:%M')} has been cancelled by the officer.",
                f"কর্মকর্তা আপনার {appt.appointment_date} তারিখের অ্যাপয়েন্টমেন্ট বাতিল করেছেন।"
            ),
            "COMPLETED": (
                f"Your appointment on {appt.appointment_date} has been marked as completed.",
                f"আপনার {appt.appointment_date} তারিখের অ্যাপয়েন্টমেন্ট সম্পন্ন হয়েছে।"
            ),
        }
        if payload.status in status_msg_map:
            msg_en, msg_bn = status_msg_map[payload.status]
            notification_service.create_notification(
                db,
                user_id=appt.citizen_id,
                message_en=msg_en,
                message_bn=msg_bn,
                redirect_url="/my-portal"
            )

    return build_appointment_response(appt)


@router.patch("/{appointment_id}/notes", response_model=AppointmentResponse)
def update_appointment_notes(
    appointment_id: uuid.UUID,
    payload: AppointmentNotesUpdate,
    db: Session = Depends(get_db),
    current_user: User = Depends(deps.get_current_active_user)
) -> Any:
    """
    Officer adds or updates consultation notes for a completed appointment.
    """
    require_agri_manage(current_user)

    appt = db.query(Appointment).filter(Appointment.id == appointment_id).first()
    if not appt:
        raise ObjectNotFoundError("Appointment not found.")

    if current_user.role == Role.AGRI_OFFICER and appt.officer_id != current_user.id:
        raise PermissionDeniedError("You can only annotate your own appointments.")

    appt.officer_notes = payload.officer_notes
    db.commit()
    db.refresh(appt)

    return build_appointment_response(appt)


@router.get("", response_model=List[AppointmentResponse])
def admin_list_all_appointments(
    status_filter: str | None = Query(None, alias="status"),
    db: Session = Depends(get_db),
    current_user: User = Depends(deps.get_current_active_user)
) -> Any:
    """
    Admin-only: view all appointments system-wide.
    """
    require_admin(current_user)

    q = db.query(Appointment)
    if status_filter:
        q = q.filter(Appointment.status == status_filter.upper())
    appts = q.order_by(Appointment.appointment_date.desc()).all()
    return [build_appointment_response(a) for a in appts]
