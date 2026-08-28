import uuid
from sqlalchemy import Column, String, Numeric, DateTime, func, Boolean
from sqlalchemy.dialects.postgresql import UUID
from sqlalchemy.orm import relationship
from app.db.session import Base


class Union(Base):
    __tablename__ = "unions"

    id = Column(UUID(as_uuid=True), primary_key=True, default=uuid.uuid4)
    name_en = Column(String(100), nullable=False)
    name_bn = Column(String(100), nullable=False)
    upazila = Column(String(100), nullable=False)
    district = Column(String(100), nullable=False)
    bkash_number = Column(String(15), nullable=True)
    nagad_number = Column(String(15), nullable=True)
    payment_instructions = Column(String(500), nullable=True)
    payment_screenshot_required = Column(Boolean, default=False, nullable=False)
    latitude = Column(Numeric(9, 6), nullable=True)
    longitude = Column(Numeric(9, 6), nullable=True)
    created_at = Column(DateTime(timezone=True), server_default=func.now(), nullable=False)
