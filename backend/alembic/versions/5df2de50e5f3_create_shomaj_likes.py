"""create_shomaj_likes

Revision ID: 5df2de50e5f3
Revises: 4cf2de40d5f2
Create Date: 2026-08-26 17:22:00

"""
from typing import Sequence, Union

from alembic import op
import sqlalchemy as sa


# revision identifiers, used by Alembic.
revision: str = '5df2de50e5f3'
down_revision: Union[str, Sequence[str], None] = '4cf2de40d5f2'
branch_labels: Union[str, Sequence[str], None] = None
depends_on: Union[str, Sequence[str], None] = None


def upgrade() -> None:
    # Create shomaj_likes table
    op.create_table(
        'shomaj_likes',
        sa.Column('post_id', sa.dialects.postgresql.UUID(as_uuid=True), nullable=False),
        sa.Column('user_id', sa.dialects.postgresql.UUID(as_uuid=True), nullable=False),
        sa.Column('created_at', sa.DateTime(timezone=True), server_default=sa.text('now()'), nullable=False),
        sa.ForeignKeyConstraint(['post_id'], ['shomaj_posts.id'], ondelete='CASCADE'),
        sa.ForeignKeyConstraint(['user_id'], ['users.id'], ondelete='CASCADE'),
        sa.PrimaryKeyConstraint('post_id', 'user_id')
    )


def downgrade() -> None:
    op.drop_table('shomaj_likes')
