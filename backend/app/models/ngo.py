import uuid
from sqlalchemy import Column, String, Boolean, DateTime, func, Text
from sqlalchemy.dialects.postgresql import UUID
from app.db.session import Base


class Ngo(Base):
    """
    Database model representing Non-Governmental Organizations (NGOs)
    operating within or providing services to the Union Parishad.
    """
    __tablename__ = "ngos"

    id = Column(UUID(as_uuid=True), primary_key=True, default=uuid.uuid4)
    name_en = Column(String(150), nullable=False)
    name_bn = Column(String(150), nullable=False)
    category = Column(String(100), nullable=False)  # e.g., Health, Education, Microfinance, Agriculture, Disaster Relief, etc.
    description_en = Column(Text, nullable=False)
    description_bn = Column(Text, nullable=False)
    
    phone = Column(String(30), nullable=False)
    email = Column(String(100), nullable=True)
    website = Column(String(200), nullable=True)
    
    office_address_en = Column(String(300), nullable=False)
    office_address_bn = Column(String(300), nullable=False)
    
    contact_person_en = Column(String(100), nullable=True)
    contact_person_bn = Column(String(100), nullable=True)
    
    is_active = Column(Boolean, default=True, nullable=False)
    created_at = Column(DateTime(timezone=True), server_default=func.now(), nullable=False)
    updated_at = Column(DateTime(timezone=True), server_default=func.now(), onupdate=func.now(), nullable=False)
