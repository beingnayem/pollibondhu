"""create_complaints

Revision ID: adf2de60f5f8
Revises: 9df2de60f5f7
Create Date: 2026-08-26 17:44:00

"""
from typing import Sequence, Union

from alembic import op
import sqlalchemy as sa


# revision identifiers, used by Alembic.
revision: str = 'adf2de60f5f8'
down_revision: Union[str, Sequence[str], None] = '9df2de60f5f7'
branch_labels: Union[str, Sequence[str], None] = None
depends_on: Union[str, Sequence[str], None] = None


def upgrade() -> None:
    # Create complaints table
    op.create_table(
        'complaints',
        sa.Column('id', sa.dialects.postgresql.UUID(as_uuid=True), nullable=False),
        sa.Column('union_id', sa.dialects.postgresql.UUID(as_uuid=True), nullable=False),
        sa.Column('citizen_id', sa.dialects.postgresql.UUID(as_uuid=True), nullable=True),
        sa.Column('title', sa.String(length=150), nullable=False),
        sa.Column('description', sa.Text(), nullable=False),
        sa.Column('category', sa.String(length=50), nullable=False),
        sa.Column('location', sa.String(length=255), nullable=True),
        sa.Column('ward_number', sa.Integer(), nullable=False),
        sa.Column('media_url', sa.String(length=255), nullable=True),
        sa.Column('is_anonymous', sa.Boolean(), nullable=False),
        sa.Column('priority', sa.String(length=20), nullable=False),
        sa.Column('status', sa.String(length=20), nullable=False),
        sa.Column('created_at', sa.DateTime(timezone=True), server_default=sa.text('now()'), nullable=False),
        sa.Column('updated_at', sa.DateTime(timezone=True), server_default=sa.text('now()'), nullable=False),
        sa.ForeignKeyConstraint(['citizen_id'], ['users.id'], ondelete='SET NULL'),
        sa.ForeignKeyConstraint(['union_id'], ['unions.id'], ondelete='CASCADE'),
        sa.PrimaryKeyConstraint('id')
    )


def downgrade() -> None:
    op.drop_table('complaints')
