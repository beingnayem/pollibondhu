import uuid
from sqlalchemy import Column, String, Boolean, DateTime, ForeignKey, Integer, CheckConstraint, Text, func
from sqlalchemy.dialects.postgresql import UUID
from sqlalchemy.orm import relationship
from app.db.session import Base


class Complaint(Base):
    __tablename__ = "complaints"

    id = Column(UUID(as_uuid=True), primary_key=True, default=uuid.uuid4)
    citizen_id = Column(UUID(as_uuid=True), ForeignKey("users.id", ondelete="SET NULL"), nullable=True)
    title = Column(String(150), nullable=False)
    description = Column(Text, nullable=False)
    category = Column(String(50), nullable=False)
    location = Column(String(255), nullable=True)
    ward_number = Column(Integer, nullable=False)
    media_url = Column(String(255), nullable=True)
    is_anonymous = Column(Boolean, default=False, nullable=False)
    priority = Column(String(20), default="Medium", nullable=False)
    status = Column(String(20), default="SUBMITTED", nullable=False)
    assigned_officer_id = Column(UUID(as_uuid=True), ForeignKey("users.id", ondelete="SET NULL"), nullable=True)
    created_at = Column(DateTime(timezone=True), server_default=func.now(), nullable=False)
    updated_at = Column(DateTime(timezone=True), server_default=func.now(), onupdate=func.now(), nullable=False)

    # Constraints
    __table_args__ = (
        CheckConstraint(
            "status IN ('SUBMITTED', 'UNDER_REVIEW', 'ASSIGNED', 'IN_PROGRESS', 'RESOLVED', 'CLOSED', 'REJECTED')",
            name="check_complaint_status"
        ),
        CheckConstraint(
            "priority IN ('Low', 'Medium', 'High', 'Critical')",
            name="check_complaint_priority"
        ),
    )
    citizen = relationship("User", foreign_keys=[citizen_id], backref="complaints")
    assigned_officer = relationship("User", foreign_keys=[assigned_officer_id], backref="assigned_complaints")



class ComplaintTimeline(Base):
    __tablename__ = "complaint_timeline_entries"

    id = Column(UUID(as_uuid=True), primary_key=True, default=uuid.uuid4)
    complaint_id = Column(UUID(as_uuid=True), ForeignKey("complaints.id", ondelete="CASCADE"), nullable=False)
    status = Column(String(20), nullable=False)
    notes = Column(Text, nullable=True)
    actor_id = Column(UUID(as_uuid=True), ForeignKey("users.id", ondelete="SET NULL"), nullable=True)
    created_at = Column(DateTime(timezone=True), server_default=func.now(), nullable=False)

    # Constraints
    __table_args__ = (
        CheckConstraint(
            "status IN ('SUBMITTED', 'UNDER_REVIEW', 'ASSIGNED', 'IN_PROGRESS', 'RESOLVED', 'CLOSED', 'REJECTED')",
            name="check_timeline_status"
        ),
    )

    # Relationships
    complaint = relationship("Complaint", backref="timeline_entries")
    actor = relationship("User", backref="timeline_actions")

