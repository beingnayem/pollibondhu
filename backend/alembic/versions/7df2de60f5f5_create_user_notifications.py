"""create_user_notifications

Revision ID: 7df2de60f5f5
Revises: 6df2de60f5f4
Create Date: 2026-08-26 17:28:00

"""
from typing import Sequence, Union

from alembic import op
import sqlalchemy as sa


# revision identifiers, used by Alembic.
revision: str = '7df2de60f5f5'
down_revision: Union[str, Sequence[str], None] = '6df2de60f5f4'
branch_labels: Union[str, Sequence[str], None] = None
depends_on: Union[str, Sequence[str], None] = None


def upgrade() -> None:
    # Create user_notifications table
    op.create_table(
        'user_notifications',
        sa.Column('id', sa.dialects.postgresql.UUID(as_uuid=True), nullable=False),
        sa.Column('user_id', sa.dialects.postgresql.UUID(as_uuid=True), nullable=False),
        sa.Column('message_en', sa.String(length=255), nullable=False),
        sa.Column('message_bn', sa.String(length=255), nullable=False),
        sa.Column('redirect_url', sa.String(length=255), nullable=True),
        sa.Column('is_read', sa.Boolean(), nullable=False, server_default=sa.text('false')),
        sa.Column('created_at', sa.DateTime(timezone=True), server_default=sa.text('now()'), nullable=False),
        sa.ForeignKeyConstraint(['user_id'], ['users.id'], ondelete='CASCADE'),
        sa.PrimaryKeyConstraint('id')
    )
    op.create_index('idx_notifications_user_unread', 'user_notifications', ['user_id', 'is_read'], unique=False)


def downgrade() -> None:
    op.drop_index('idx_notifications_user_unread', table_name='user_notifications')
    op.drop_table('user_notifications')
