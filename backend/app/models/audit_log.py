import uuid
from sqlalchemy import Column, DateTime, ForeignKey, Index, JSON, String, func
from sqlalchemy.dialects.postgresql import JSONB, UUID
from sqlalchemy.orm import relationship

from app.db.session import Base


class AuditLog(Base):
    __tablename__ = "audit_logs"

    id = Column(UUID(as_uuid=True), primary_key=True, default=uuid.uuid4)
    actor_id = Column(UUID(as_uuid=True), ForeignKey("users.id", ondelete="SET NULL"), nullable=True, index=True)
    action = Column(String(100), nullable=False, index=True)
    entity = Column(String(100), nullable=False, index=True)
    entity_id = Column(String(100), nullable=True, index=True)
    occurred_at = Column(DateTime(timezone=True), server_default=func.now(), nullable=False, index=True)
    metadata_json = Column(JSON().with_variant(JSONB, "postgresql"), nullable=False, default=dict)

    actor = relationship("User", foreign_keys=[actor_id], backref="audit_logs")

    __table_args__ = (
        Index("idx_audit_logs_filters", "actor_id", "action", "entity", "occurred_at"),
    )
