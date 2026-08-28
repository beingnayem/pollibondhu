import uuid
from sqlalchemy import Column, String, DateTime, ForeignKey, Text, func, CheckConstraint, Numeric
from sqlalchemy.dialects.postgresql import UUID
from sqlalchemy.orm import relationship
from app.db.session import Base


class Payment(Base):
    __tablename__ = "payments"

    id = Column(UUID(as_uuid=True), primary_key=True, default=uuid.uuid4)
    application_id = Column(UUID(as_uuid=True), ForeignKey("service_applications.id", ondelete="CASCADE"), nullable=False)
    method = Column(String(50), nullable=False)
    amount = Column(Numeric(precision=10, scale=2), nullable=False)
    transaction_id = Column(String(100), unique=True, index=True, nullable=False)
    screenshot_url = Column(String(255), nullable=True)
    status = Column(String(50), default="Pending", nullable=False)
    submitted_at = Column(DateTime(timezone=True), server_default=func.now(), nullable=False)
    verified_at = Column(DateTime(timezone=True), nullable=True)
    verified_by = Column(UUID(as_uuid=True), ForeignKey("users.id", ondelete="RESTRICT"), nullable=True)
    rejection_reason = Column(Text, nullable=True)

    # Constraints
    __table_args__ = (
        CheckConstraint(
            "status IN ('Pending', 'Verified', 'Rejected', 'VERIFIED', 'REJECTED')",
            name="check_payment_status"
        ),
    )

    # Relationships
    application = relationship("ServiceApplication", backref="payments")
    verifier = relationship("User", foreign_keys=[verified_by], backref="verified_payments")
