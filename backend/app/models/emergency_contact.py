import uuid
from sqlalchemy import Column, String, Boolean, DateTime, func
from sqlalchemy.dialects.postgresql import UUID
from app.db.session import Base


class EmergencyContact(Base):
    """
    Database model representing emergency contacts (Fire Service, Police, Ambulance, etc.)
    available for citizens of the Union Parishad.
    """
    __tablename__ = "emergency_contacts"

    id = Column(UUID(as_uuid=True), primary_key=True, default=uuid.uuid4)
    name_en = Column(String(150), nullable=False)
    name_bn = Column(String(150), nullable=False)
    phone = Column(String(30), nullable=False)
    category = Column(String(100), nullable=False)  # e.g., Fire Service, Police, Medical/Ambulance, Disaster Management, Union Helpline
    is_active = Column(Boolean, default=True, nullable=False)
    created_at = Column(DateTime(timezone=True), server_default=func.now(), nullable=False)
    updated_at = Column(DateTime(timezone=True), server_default=func.now(), onupdate=func.now(), nullable=False)
