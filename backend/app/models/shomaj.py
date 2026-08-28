import uuid
from sqlalchemy import Column, String, Integer, Boolean, DateTime, ForeignKey, Text, CheckConstraint, Index, func
from sqlalchemy.dialects.postgresql import UUID
from sqlalchemy.orm import relationship
from app.db.session import Base


class ShomajPost(Base):
    __tablename__ = "shomaj_posts"

    id = Column(UUID(as_uuid=True), primary_key=True, default=uuid.uuid4)
    user_id = Column(UUID(as_uuid=True), ForeignKey("users.id", ondelete="CASCADE"), nullable=False)
    ward_number = Column(Integer, nullable=False)
    content = Column(Text, nullable=False)
    category = Column(String(50), nullable=False, default="General")
    media_url = Column(String(255), nullable=True)
    is_hidden = Column(Boolean, default=False, nullable=False)
    created_at = Column(DateTime(timezone=True), server_default=func.now(), nullable=False)

    # Constraints & Indexes
    __table_args__ = (
        CheckConstraint(
            "ward_number >= 1 AND ward_number <= 9",
            name="check_shomaj_post_ward"
        ),
        Index("idx_shomaj_posts_ward", "ward_number"),
    )

    # Relationships
    user = relationship("User", backref="shomaj_posts")


class ShomajLike(Base):
    __tablename__ = "shomaj_likes"

    post_id = Column(UUID(as_uuid=True), ForeignKey("shomaj_posts.id", ondelete="CASCADE"), primary_key=True)
    user_id = Column(UUID(as_uuid=True), ForeignKey("users.id", ondelete="CASCADE"), primary_key=True)
    created_at = Column(DateTime(timezone=True), server_default=func.now(), nullable=False)

    # Relationships
    post = relationship("ShomajPost", backref="post_likes")
    user = relationship("User", backref="user_likes")


class ShomajComment(Base):
    __tablename__ = "shomaj_comments"

    id = Column(UUID(as_uuid=True), primary_key=True, default=uuid.uuid4)
    post_id = Column(UUID(as_uuid=True), ForeignKey("shomaj_posts.id", ondelete="CASCADE"), nullable=False)
    user_id = Column(UUID(as_uuid=True), ForeignKey("users.id", ondelete="CASCADE"), nullable=False)
    parent_id = Column(UUID(as_uuid=True), ForeignKey("shomaj_comments.id", ondelete="CASCADE"), nullable=True)
    content = Column(Text, nullable=False)
    created_at = Column(DateTime(timezone=True), server_default=func.now(), nullable=False)

    # Constraints & Indexes
    __table_args__ = (
        Index("idx_shomaj_comments_post", "post_id"),
        Index("idx_shomaj_comments_parent", "parent_id"),
    )

    # Relationships
    post = relationship("ShomajPost", backref="post_comments")
    user = relationship("User", backref="user_comments")
    parent = relationship("ShomajComment", remote_side=[id], backref="replies")


class ShomajBookmark(Base):
    __tablename__ = "shomaj_bookmarks"

    post_id = Column(UUID(as_uuid=True), ForeignKey("shomaj_posts.id", ondelete="CASCADE"), primary_key=True)
    user_id = Column(UUID(as_uuid=True), ForeignKey("users.id", ondelete="CASCADE"), primary_key=True)
    created_at = Column(DateTime(timezone=True), server_default=func.now(), nullable=False)

    # Relationships
    post = relationship("ShomajPost", backref="post_bookmarks")
    user = relationship("User", backref="user_bookmarks")


class ShomajPostReport(Base):
    __tablename__ = "shomaj_post_reports"

    id = Column(UUID(as_uuid=True), primary_key=True, default=uuid.uuid4)
    post_id = Column(UUID(as_uuid=True), ForeignKey("shomaj_posts.id", ondelete="CASCADE"), nullable=False)
    user_id = Column(UUID(as_uuid=True), ForeignKey("users.id", ondelete="CASCADE"), nullable=False)
    reason = Column(String(255), nullable=False)
    details = Column(Text, nullable=True)
    created_at = Column(DateTime(timezone=True), server_default=func.now(), nullable=False)

    # Relationships
    post = relationship("ShomajPost", backref="post_reports")
    user = relationship("User", backref="user_reported_posts")




