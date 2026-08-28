"""create_shomaj_comments

Revision ID: 6df2de60f5f4
Revises: 5df2de50e5f3
Create Date: 2026-08-26 17:24:00

"""
from typing import Sequence, Union

from alembic import op
import sqlalchemy as sa


# revision identifiers, used by Alembic.
revision: str = '6df2de60f5f4'
down_revision: Union[str, Sequence[str], None] = '5df2de50e5f3'
branch_labels: Union[str, Sequence[str], None] = None
depends_on: Union[str, Sequence[str], None] = None


def upgrade() -> None:
    # Create shomaj_comments table
    op.create_table(
        'shomaj_comments',
        sa.Column('id', sa.dialects.postgresql.UUID(as_uuid=True), nullable=False),
        sa.Column('post_id', sa.dialects.postgresql.UUID(as_uuid=True), nullable=False),
        sa.Column('user_id', sa.dialects.postgresql.UUID(as_uuid=True), nullable=False),
        sa.Column('parent_id', sa.dialects.postgresql.UUID(as_uuid=True), nullable=True),
        sa.Column('content', sa.Text(), nullable=False),
        sa.Column('created_at', sa.DateTime(timezone=True), server_default=sa.text('now()'), nullable=False),
        sa.ForeignKeyConstraint(['post_id'], ['shomaj_posts.id'], ondelete='CASCADE'),
        sa.ForeignKeyConstraint(['user_id'], ['users.id'], ondelete='CASCADE'),
        sa.ForeignKeyConstraint(['parent_id'], ['shomaj_comments.id'], ondelete='CASCADE'),
        sa.PrimaryKeyConstraint('id')
    )
    op.create_index('idx_shomaj_comments_post', 'shomaj_comments', ['post_id'], unique=False)
    op.create_index('idx_shomaj_comments_parent', 'shomaj_comments', ['parent_id'], unique=False)


def downgrade() -> None:
    op.drop_index('idx_shomaj_comments_parent', table_name='shomaj_comments')
    op.drop_index('idx_shomaj_comments_post', table_name='shomaj_comments')
    op.drop_table('shomaj_comments')
