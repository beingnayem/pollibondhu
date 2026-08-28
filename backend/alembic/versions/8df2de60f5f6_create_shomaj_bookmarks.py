"""create_shomaj_bookmarks

Revision ID: 8df2de60f5f6
Revises: 7df2de60f5f5
Create Date: 2026-08-26 17:31:00

"""
from typing import Sequence, Union

from alembic import op
import sqlalchemy as sa


# revision identifiers, used by Alembic.
revision: str = '8df2de60f5f6'
down_revision: Union[str, Sequence[str], None] = '7df2de60f5f5'
branch_labels: Union[str, Sequence[str], None] = None
depends_on: Union[str, Sequence[str], None] = None


def upgrade() -> None:
    # Create shomaj_bookmarks table
    op.create_table(
        'shomaj_bookmarks',
        sa.Column('post_id', sa.dialects.postgresql.UUID(as_uuid=True), nullable=False),
        sa.Column('user_id', sa.dialects.postgresql.UUID(as_uuid=True), nullable=False),
        sa.Column('created_at', sa.DateTime(timezone=True), server_default=sa.text('now()'), nullable=False),
        sa.ForeignKeyConstraint(['post_id'], ['shomaj_posts.id'], ondelete='CASCADE'),
        sa.ForeignKeyConstraint(['user_id'], ['users.id'], ondelete='CASCADE'),
        sa.PrimaryKeyConstraint('post_id', 'user_id')
    )


def downgrade() -> None:
    op.drop_table('shomaj_bookmarks')
