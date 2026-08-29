import uuid
from sqlalchemy import Column, String, Boolean, DateTime, ForeignKey, Integer, func, Identity
from sqlalchemy.dialects.postgresql import UUID
from sqlalchemy.orm import relationship
from app.db.session import Base

class Certificate(Base):
    __tablename__ = "certificates"

    id = Column(UUID(as_uuid=True), primary_key=True, default=uuid.uuid4)
    application_id = Column(UUID(as_uuid=True), ForeignKey("service_applications.id", ondelete="CASCADE"), unique=True, nullable=False)
    certificate_number = Column(String(50), unique=True, nullable=False, index=True)
    verification_token = Column(String(100), unique=True, nullable=False, index=True)
    issued_at = Column(DateTime(timezone=True), server_default=func.now(), nullable=False)
    issued_by_id = Column(UUID(as_uuid=True), ForeignKey("users.id", ondelete="SET NULL"), nullable=True)
    pdf_path = Column(String(255), nullable=True)
    qr_code_path = Column(String(255), nullable=True)
    is_active = Column(Boolean, default=True, nullable=False)
    
    # Sequence auto-increment helper (Identity) mapped for SQLAlchemy
    id_seq = Column(Integer, Identity(always=False, start=1, cycle=False), unique=True, nullable=True)

    application = relationship("ServiceApplication", back_populates="certificate")
    issued_by = relationship("User")

    @property
    def pdf_url(self) -> str | None:
        return f"/api/static/certificates/{self.certificate_number}.pdf" if self.pdf_path else None

    @property
    def qr_code_url(self) -> str | None:
        # QR images are generated on demand; certificates do not need QR files
        # persisted on the application filesystem.
        return f"/api/v1/certificates/{self.id}/qr"
