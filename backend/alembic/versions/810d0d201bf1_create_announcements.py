"""create_announcements

Revision ID: 810d0d201bf1
Revises: 3ca446a6f010
Create Date: 2026-08-27 05:34:38.657801

"""
from typing import Sequence, Union

from alembic import op
import sqlalchemy as sa


# revision identifiers, used by Alembic.
revision: str = '810d0d201bf1'
down_revision: Union[str, Sequence[str], None] = '3ca446a6f010'
branch_labels: Union[str, Sequence[str], None] = None
depends_on: Union[str, Sequence[str], None] = None


def upgrade() -> None:
    op.create_table(
        'announcements',
        sa.Column('id', sa.UUID(), nullable=False),
        sa.Column('title_en', sa.String(length=150), nullable=False),
        sa.Column('title_bn', sa.String(length=150), nullable=False),
        sa.Column('content_en', sa.Text(), nullable=False),
        sa.Column('content_bn', sa.Text(), nullable=False),
        sa.Column('status', sa.String(length=20), nullable=False),
        sa.Column('target_type', sa.String(length=20), nullable=False),
        sa.Column('target_value', sa.String(length=100), nullable=True),
        sa.Column('scheduled_at', sa.DateTime(timezone=True), nullable=True),
        sa.Column('expires_at', sa.DateTime(timezone=True), nullable=True),
        sa.Column('created_at', sa.DateTime(timezone=True), server_default=sa.text('now()'), nullable=False),
        sa.Column('updated_at', sa.DateTime(timezone=True), server_default=sa.text('now()'), nullable=False),
        sa.Column('author_id', sa.UUID(), nullable=True),
        sa.PrimaryKeyConstraint('id'),
        sa.ForeignKeyConstraint(['author_id'], ['users.id'], ondelete='SET NULL')
    )
    op.create_index('idx_announcements_status', 'announcements', ['status'])
    op.create_index('idx_announcements_target', 'announcements', ['target_type', 'target_value'])
    op.create_index('idx_announcements_dates', 'announcements', ['scheduled_at', 'expires_at'])


def downgrade() -> None:
    op.drop_index('idx_announcements_dates', table_name='announcements')
    op.drop_index('idx_announcements_target', table_name='announcements')
    op.drop_index('idx_announcements_status', table_name='announcements')
    op.drop_table('announcements')

