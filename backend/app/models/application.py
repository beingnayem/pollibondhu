import uuid
from sqlalchemy import Column, String, DateTime, ForeignKey, Text, func, CheckConstraint, JSON, Index, UniqueConstraint
from sqlalchemy.dialects.postgresql import UUID, JSONB
from sqlalchemy.orm import relationship
from app.db.session import Base


class ServiceApplication(Base):
    __tablename__ = "service_applications"

    id = Column(UUID(as_uuid=True), primary_key=True, default=uuid.uuid4)
    citizen_id = Column(UUID(as_uuid=True), ForeignKey("users.id", ondelete="RESTRICT"), nullable=False)
    form_id = Column(UUID(as_uuid=True), ForeignKey("service_forms.id", ondelete="RESTRICT"), nullable=False)
    tracking_id = Column(String(50), nullable=True, unique=True, index=True)
    current_status = Column(String(50), default="Submitted", nullable=False)
    submitted_values = Column(JSON().with_variant(JSONB, "postgresql"), nullable=False)
    schema_snapshot = Column(JSON().with_variant(JSONB, "postgresql"), nullable=False)
    assigned_officer_id = Column(UUID(as_uuid=True), ForeignKey("users.id", ondelete="SET NULL"), nullable=True)
    created_at = Column(DateTime(timezone=True), server_default=func.now(), nullable=False)
    updated_at = Column(DateTime(timezone=True), server_default=func.now(), onupdate=func.now(), nullable=False)

    # Constraints
    __table_args__ = (
        CheckConstraint(
            "current_status IN ('Submitted', 'Payment Pending', 'Payment Verification Pending', 'Payment Rejected', 'Under Review', 'Awaiting Signature', 'Approved', 'Rejected', 'Issued')",
            name="check_application_status"
        ),
        Index("idx_applications_tracking_id", "tracking_id", unique=True),
    )
    citizen = relationship("User", foreign_keys=[citizen_id], backref="citizen_applications")
    form = relationship("ServiceForm", backref="applications")
    assigned_officer = relationship("User", foreign_keys=[assigned_officer_id], backref="officer_applications")
    history = relationship("ApplicationStatusHistory", back_populates="application", cascade="all, delete-orphan")
    certificate = relationship("Certificate", back_populates="application", uselist=False, cascade="all, delete-orphan")


class ApplicationStatusHistory(Base):
    __tablename__ = "application_status_history"

    id = Column(UUID(as_uuid=True), primary_key=True, default=uuid.uuid4)
    application_id = Column(UUID(as_uuid=True), ForeignKey("service_applications.id", ondelete="CASCADE"), nullable=False)
    old_status = Column(String(50), nullable=True)
    new_status = Column(String(50), nullable=False)
    comment = Column(Text, nullable=True)
    changed_by = Column(UUID(as_uuid=True), ForeignKey("users.id", ondelete="RESTRICT"), nullable=False)
    changed_at = Column(DateTime(timezone=True), server_default=func.now(), nullable=False)

    # Relationships
    application = relationship("ServiceApplication", back_populates="history")
    author = relationship("User", foreign_keys=[changed_by], backref="status_mutations")
