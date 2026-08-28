"""add_assigned_officer_id_to_complaints

Revision ID: cdf2de60f6f0
Revises: bdf2de60f5f9
Create Date: 2026-08-27 00:17:00

"""
from typing import Sequence, Union

from alembic import op
import sqlalchemy as sa


# revision identifiers, used by Alembic.
revision: str = 'cdf2de60f6f0'
down_revision: Union[str, Sequence[str], None] = 'bdf2de60f5f9'
branch_labels: Union[str, Sequence[str], None] = None
depends_on: Union[str, Sequence[str], None] = None


def upgrade() -> None:
    op.add_column(
        'complaints',
        sa.Column('assigned_officer_id', sa.dialects.postgresql.UUID(as_uuid=True), nullable=True)
    )
    op.create_foreign_key(
        'fk_complaints_assigned_officer',
        'complaints',
        'users',
        ['assigned_officer_id'],
        ['id'],
        ondelete='SET NULL'
    )


def downgrade() -> None:
    op.drop_constraint('fk_complaints_assigned_officer', 'complaints', type_='foreignkey')
    op.drop_column('complaints', 'assigned_officer_id')
