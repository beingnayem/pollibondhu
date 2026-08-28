import uuid
from sqlalchemy import Column, String, Text, DateTime, ForeignKey, func
from sqlalchemy.dialects.postgresql import UUID
from sqlalchemy.orm import relationship
from app.db.session import Base

class Announcement(Base):
    __tablename__ = "announcements"

    id = Column(UUID(as_uuid=True), primary_key=True, default=uuid.uuid4)
    title_en = Column(String(150), nullable=False)
    title_bn = Column(String(150), nullable=False)
    content_en = Column(Text, nullable=False)
    content_bn = Column(Text, nullable=False)
    
    # 'Draft', 'Published', 'Scheduled'
    status = Column(String(20), nullable=False, default="Draft")
    
    # 'All', 'Ward', 'Group'
    target_type = Column(String(20), nullable=False, default="All")
    
    # ward number (e.g. "3") or group identifier (e.g. "Citizen", "Staff", "Agriculture")
    target_value = Column(String(100), nullable=True)
    
    scheduled_at = Column(DateTime(timezone=True), nullable=True)
    expires_at = Column(DateTime(timezone=True), nullable=True)
    
    created_at = Column(DateTime(timezone=True), server_default=func.now(), nullable=False)
    updated_at = Column(DateTime(timezone=True), server_default=func.now(), onupdate=func.now(), nullable=False)
    
    author_id = Column(UUID(as_uuid=True), ForeignKey("users.id", ondelete="SET NULL"), nullable=True)
    
    # Relationships
    author = relationship("User", backref="created_announcements")
