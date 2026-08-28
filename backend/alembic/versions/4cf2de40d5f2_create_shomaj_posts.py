"""create_shomaj_posts

Revision ID: 4cf2de40d5f2
Revises: 3bf1de20f2e4
Create Date: 2026-08-26 17:11:00

"""
from typing import Sequence, Union

from alembic import op
import sqlalchemy as sa


# revision identifiers, used by Alembic.
revision: str = '4cf2de40d5f2'
down_revision: Union[str, Sequence[str], None] = '3bf1de20f2e4'
branch_labels: Union[str, Sequence[str], None] = None
depends_on: Union[str, Sequence[str], None] = None


def upgrade() -> None:
    # Create shomaj_posts table
    op.create_table(
        'shomaj_posts',
        sa.Column('id', sa.dialects.postgresql.UUID(as_uuid=True), nullable=False),
        sa.Column('user_id', sa.dialects.postgresql.UUID(as_uuid=True), nullable=False),
        sa.Column('ward_number', sa.Integer(), nullable=False),
        sa.Column('content', sa.Text(), nullable=False),
        sa.Column('category', sa.String(length=50), nullable=False, server_default=sa.text("'General'")),
        sa.Column('media_url', sa.String(length=255), nullable=True),
        sa.Column('is_hidden', sa.Boolean(), nullable=False, server_default=sa.text('false')),
        sa.Column('created_at', sa.DateTime(timezone=True), server_default=sa.text('now()'), nullable=False),
        sa.ForeignKeyConstraint(['user_id'], ['users.id'], ondelete='CASCADE'),
        sa.PrimaryKeyConstraint('id'),
        sa.CheckConstraint(
            'ward_number >= 1 AND ward_number <= 9',
            name='check_shomaj_post_ward'
        )
    )
    op.create_index('idx_shomaj_posts_ward', 'shomaj_posts', ['ward_number'], unique=False)


def downgrade() -> None:
    op.drop_index('idx_shomaj_posts_ward', table_name='shomaj_posts')
    op.drop_table('shomaj_posts')
