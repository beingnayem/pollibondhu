import uuid
from sqlalchemy import Column, String, Integer, Date, DateTime, ForeignKey, func
from sqlalchemy.dialects.postgresql import UUID
from sqlalchemy.orm import relationship
from app.db.session import Base


class Profile(Base):
    __tablename__ = "profiles"

    id = Column(UUID(as_uuid=True), primary_key=True, default=uuid.uuid4)
    user_id = Column(UUID(as_uuid=True), ForeignKey("users.id", ondelete="CASCADE"), unique=True, nullable=False)
    full_name_en = Column(String(100), nullable=False)
    full_name_bn = Column(String(100), nullable=False)
    nid = Column(String(20), unique=True, index=True, nullable=True)
    brn = Column(String(20), unique=True, index=True, nullable=True)
    date_of_birth = Column(Date, nullable=False)
    ward_number = Column(Integer, nullable=False)
    village = Column(String(100), nullable=False)
    profile_picture_url = Column(String(255), nullable=True)
    created_at = Column(DateTime(timezone=True), server_default=func.now(), nullable=False)

    # Relationships
    user = relationship("User", back_populates="profile")
