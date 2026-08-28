import uuid
from datetime import date, time
from typing import Optional, List
from pydantic import BaseModel, field_validator


# ── Day label helper ────────────────────────────────────────────────────────
DAY_NAMES = ["Monday", "Tuesday", "Wednesday", "Thursday", "Friday", "Saturday"]


# ── OfficerAvailability schemas ─────────────────────────────────────────────

class OfficerAvailabilityUpsert(BaseModel):
    """Upsert payload for a single day's availability window."""
    day_of_week: int  # 0–5
    start_time: time
    end_time: time
    slot_duration_minutes: int = 30
    is_active: bool = True

    @field_validator("day_of_week")
    @classmethod
    def validate_day(cls, v: int) -> int:
        if v not in range(6):
            raise ValueError("day_of_week must be 0 (Monday) to 5 (Saturday).")
        return v

    @field_validator("slot_duration_minutes")
    @classmethod
    def validate_duration(cls, v: int) -> int:
        if v not in (15, 20, 30, 45, 60):
            raise ValueError("slot_duration_minutes must be one of: 15, 20, 30, 45, 60.")
        return v

    @field_validator("end_time")
    @classmethod
    def validate_end_after_start(cls, v: time, info: any) -> time:
        start = info.data.get("start_time")
        if start and v <= start:
            raise ValueError("end_time must be after start_time.")
        return v


class OfficerAvailabilityResponse(BaseModel):
    id: uuid.UUID
    officer_id: uuid.UUID
    day_of_week: int
    day_label: str
    start_time: time
    end_time: time
    slot_duration_minutes: int
    is_active: bool

    model_config = {"from_attributes": True}

    @classmethod
    def from_orm_with_label(cls, obj: any) -> "OfficerAvailabilityResponse":
        return cls(
            id=obj.id,
            officer_id=obj.officer_id,
            day_of_week=obj.day_of_week,
            day_label=DAY_NAMES[obj.day_of_week],
            start_time=obj.start_time,
            end_time=obj.end_time,
            slot_duration_minutes=obj.slot_duration_minutes,
            is_active=obj.is_active
        )


# ── Slot schemas ─────────────────────────────────────────────────────────────

class SlotResponse(BaseModel):
    """A single bookable time window returned by the slots endpoint."""
    time_slot_start: time
    time_slot_end: time
    is_available: bool


# ── Officer list schema ──────────────────────────────────────────────────────

class OfficerSummary(BaseModel):
    id: uuid.UUID
    phone: str
    full_name_en: str
    full_name_bn: str
    has_availability: bool

    model_config = {"from_attributes": True}


# ── Appointment schemas ──────────────────────────────────────────────────────

class AppointmentCreate(BaseModel):
    officer_id: uuid.UUID
    appointment_date: date
    time_slot_start: time
    topic: str
    citizen_notes: Optional[str] = None

    @field_validator("topic")
    @classmethod
    def validate_topic(cls, v: str) -> str:
        v = v.strip()
        if not v:
            raise ValueError("Topic cannot be empty.")
        if len(v) > 200:
            raise ValueError("Topic must be 200 characters or fewer.")
        return v


class AppointmentStatusUpdate(BaseModel):
    status: str

    @field_validator("status")
    @classmethod
    def validate_status(cls, v: str) -> str:
        allowed = {"CONFIRMED", "CANCELLED", "COMPLETED", "NO_SHOW"}
        if v not in allowed:
            raise ValueError(f"Status must be one of: {', '.join(sorted(allowed))}.")
        return v


class AppointmentNotesUpdate(BaseModel):
    officer_notes: str


class CitizenSummary(BaseModel):
    id: uuid.UUID
    phone: str
    full_name_en: str
    full_name_bn: str

    model_config = {"from_attributes": True}


class AppointmentResponse(BaseModel):
    id: uuid.UUID
    appointment_date: date
    time_slot_start: time
    time_slot_end: time
    topic: str
    citizen_notes: Optional[str]
    officer_notes: Optional[str]
    status: str
    created_at: str

    # Embedded summaries
    officer: Optional[OfficerSummary]
    citizen: Optional[CitizenSummary]

    model_config = {"from_attributes": True}
