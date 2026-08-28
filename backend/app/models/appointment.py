import uuid
from sqlalchemy import (
    Column, String, Boolean, Date, Time, Integer,
    DateTime, ForeignKey, Text, func, CheckConstraint, UniqueConstraint
)
from sqlalchemy.dialects.postgresql import UUID
from sqlalchemy.orm import relationship
from app.db.session import Base


class OfficerAvailability(Base):
    """
    Defines the weekly recurring working schedule for an AgricultureOfficer.
    One row per day_of_week (0=Monday … 5=Saturday; 6=Sunday is not bookable).
    """
    __tablename__ = "officer_availability"

    id = Column(UUID(as_uuid=True), primary_key=True, default=uuid.uuid4)
    officer_id = Column(UUID(as_uuid=True), ForeignKey("users.id", ondelete="CASCADE"), nullable=False)

    # 0=Monday, 1=Tuesday, ..., 5=Saturday
    day_of_week = Column(Integer, nullable=False)
    start_time = Column(Time, nullable=False)
    end_time = Column(Time, nullable=False)
    slot_duration_minutes = Column(Integer, nullable=False, default=30)
    is_active = Column(Boolean, nullable=False, default=True)

    created_at = Column(DateTime(timezone=True), server_default=func.now(), nullable=False)
    updated_at = Column(DateTime(timezone=True), server_default=func.now(), onupdate=func.now(), nullable=False)

    __table_args__ = (
        UniqueConstraint("officer_id", "day_of_week", name="uq_officer_day"),
        CheckConstraint("day_of_week BETWEEN 0 AND 5", name="check_officer_day_range"),
        CheckConstraint("slot_duration_minutes IN (15, 20, 30, 45, 60)", name="check_slot_duration"),
    )

    # Relationships
    officer = relationship("User", foreign_keys=[officer_id], backref="availability_slots")


class Appointment(Base):
    """
    A single confirmed or pending booking between a citizen and an AgricultureOfficer.
    The unique constraint on (officer_id, appointment_date, time_slot_start) enforces
    no double-booking at the database level.
    """
    __tablename__ = "appointments"

    id = Column(UUID(as_uuid=True), primary_key=True, default=uuid.uuid4)
    officer_id = Column(UUID(as_uuid=True), ForeignKey("users.id", ondelete="SET NULL"), nullable=True)
    citizen_id = Column(UUID(as_uuid=True), ForeignKey("users.id", ondelete="SET NULL"), nullable=True)

    appointment_date = Column(Date, nullable=False)
    time_slot_start = Column(Time, nullable=False)
    time_slot_end = Column(Time, nullable=False)

    topic = Column(String(200), nullable=False)
    citizen_notes = Column(Text, nullable=True)
    officer_notes = Column(Text, nullable=True)

    status = Column(String(20), nullable=False, default="PENDING")

    created_at = Column(DateTime(timezone=True), server_default=func.now(), nullable=False)
    updated_at = Column(DateTime(timezone=True), server_default=func.now(), onupdate=func.now(), nullable=False)

    __table_args__ = (
        # DB-level double booking guard
        UniqueConstraint("officer_id", "appointment_date", "time_slot_start", name="uq_appointment_slot"),
        CheckConstraint(
            "status IN ('PENDING', 'CONFIRMED', 'CANCELLED', 'COMPLETED', 'NO_SHOW')",
            name="check_appointment_status"
        ),
    )

    # Relationships
    officer = relationship("User", foreign_keys=[officer_id], backref="officer_appointments")
    citizen = relationship("User", foreign_keys=[citizen_id], backref="citizen_appointments")
