import uuid
from sqlalchemy import Column, String, Text, DateTime, func
from sqlalchemy.dialects.postgresql import UUID
from app.db.session import Base

class Crop(Base):
    __tablename__ = "crops"

    id = Column(UUID(as_uuid=True), primary_key=True, default=uuid.uuid4)
    name_en = Column(String(100), nullable=False)
    name_bn = Column(String(100), nullable=False)
    season_en = Column(String(50), nullable=False)  # Rabi, Kharif-1, Kharif-2, etc.
    season_bn = Column(String(50), nullable=False)  # রবি, খরিপ-১, খরিপ-২, ইত্যাদি।
    sowing_time_en = Column(String(100), nullable=True)
    sowing_time_bn = Column(String(100), nullable=True)
    harvesting_time_en = Column(String(100), nullable=True)
    harvesting_time_bn = Column(String(100), nullable=True)
    description_en = Column(Text, nullable=True)
    description_bn = Column(Text, nullable=True)
    guidelines_en = Column(Text, nullable=True)
    guidelines_bn = Column(Text, nullable=True)
    created_at = Column(DateTime(timezone=True), server_default=func.now(), nullable=False)
    updated_at = Column(DateTime(timezone=True), server_default=func.now(), onupdate=func.now(), nullable=False)
