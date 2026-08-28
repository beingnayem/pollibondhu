import uuid
from sqlalchemy import Column, String, Float, Integer, DateTime, func, Text, ForeignKey
from sqlalchemy.dialects.postgresql import UUID
from sqlalchemy.orm import relationship
from app.db.session import Base


class DevelopmentProject(Base):
    """
    Database model representing infrastructure development, sanitation, or civic
    welfare projects initiated by the Union Parishad.
    """
    __tablename__ = "development_projects"

    id = Column(UUID(as_uuid=True), primary_key=True, default=uuid.uuid4)
    title_en = Column(String(150), nullable=False)
    title_bn = Column(String(150), nullable=False)
    description_en = Column(Text, nullable=False)
    description_bn = Column(Text, nullable=False)
    
    budget = Column(Float, nullable=False)
    location_en = Column(String(150), nullable=False)
    location_bn = Column(String(150), nullable=False)
    
    start_date = Column(DateTime(timezone=True), nullable=False)
    end_date = Column(DateTime(timezone=True), nullable=False)
    
    status = Column(String(50), default="PLANNING", nullable=False)  # PLANNING, ONGOING, COMPLETED, SUSPENDED
    progress = Column(Integer, default=0, nullable=False)  # 0 to 100
    
    contractor_name_en = Column(String(150), nullable=True)
    contractor_name_bn = Column(String(150), nullable=True)
    
    created_at = Column(DateTime(timezone=True), server_default=func.now(), nullable=False)
    updated_at = Column(DateTime(timezone=True), server_default=func.now(), onupdate=func.now(), nullable=False)

    # Relationships
    timeline_updates = relationship(
        "ProjectTimelineUpdate", 
        back_populates="project", 
        cascade="all, delete-orphan", 
        order_by="ProjectTimelineUpdate.updated_at.desc()"
    )


class ProjectTimelineUpdate(Base):
    """
    Model representing chronological progress updates/milestones posted by the
    Parishad or contractor on a specific development project.
    """
    __tablename__ = "project_timeline_updates"

    id = Column(UUID(as_uuid=True), primary_key=True, default=uuid.uuid4)
    project_id = Column(UUID(as_uuid=True), ForeignKey("development_projects.id", ondelete="CASCADE"), nullable=False)
    
    update_title_en = Column(String(150), nullable=False)
    update_title_bn = Column(String(150), nullable=False)
    update_description_en = Column(Text, nullable=False)
    update_description_bn = Column(Text, nullable=False)
    
    progress = Column(Integer, nullable=False)  # Progress status at this checkpoint
    
    updated_at = Column(DateTime(timezone=True), server_default=func.now(), nullable=False)

    # Relationships
    project = relationship("DevelopmentProject", back_populates="timeline_updates")
