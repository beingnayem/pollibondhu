"""create audit logs

Revision ID: odf2de60f7f2
Revises: 724485652956
"""
from typing import Sequence, Union

from alembic import op
import sqlalchemy as sa
from sqlalchemy.dialects import postgresql

revision: str = "odf2de60f7f2"
down_revision: Union[str, Sequence[str], None] = "724485652956"
branch_labels = None
depends_on = None


def upgrade() -> None:
    op.create_table(
        "audit_logs",
        sa.Column("id", postgresql.UUID(as_uuid=True), nullable=False),
        sa.Column("actor_id", postgresql.UUID(as_uuid=True), nullable=True),
        sa.Column("action", sa.String(length=100), nullable=False),
        sa.Column("entity", sa.String(length=100), nullable=False),
        sa.Column("entity_id", sa.String(length=100), nullable=True),
        sa.Column("occurred_at", sa.DateTime(timezone=True), server_default=sa.text("now()"), nullable=False),
        sa.Column("metadata_json", postgresql.JSONB(astext_type=sa.Text()), nullable=False),
        sa.ForeignKeyConstraint(["actor_id"], ["users.id"], ondelete="SET NULL"),
        sa.PrimaryKeyConstraint("id"),
    )
    op.create_index("ix_audit_logs_actor_id", "audit_logs", ["actor_id"])
    op.create_index("ix_audit_logs_action", "audit_logs", ["action"])
    op.create_index("ix_audit_logs_entity", "audit_logs", ["entity"])
    op.create_index("ix_audit_logs_entity_id", "audit_logs", ["entity_id"])
    op.create_index("ix_audit_logs_occurred_at", "audit_logs", ["occurred_at"])
    op.create_index("idx_audit_logs_filters", "audit_logs", ["actor_id", "action", "entity", "occurred_at"])


def downgrade() -> None:
    op.drop_index("idx_audit_logs_filters", table_name="audit_logs")
    for name in ("ix_audit_logs_occurred_at", "ix_audit_logs_entity_id", "ix_audit_logs_entity", "ix_audit_logs_action", "ix_audit_logs_actor_id"):
        op.drop_index(name, table_name="audit_logs")
    op.drop_table("audit_logs")
