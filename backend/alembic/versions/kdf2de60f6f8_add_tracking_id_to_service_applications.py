"""add_tracking_id_to_service_applications

Revision ID: kdf2de60f6f8
Revises: jdf2de60f6f7
Create Date: 2026-08-27 01:26:00

"""
from typing import Sequence, Union

from alembic import op
import sqlalchemy as sa


# revision identifiers, used by Alembic.
revision: str = 'kdf2de60f6f8'
down_revision: Union[str, Sequence[str], None] = 'jdf2de60f6f7'
branch_labels: Union[str, Sequence[str], None] = None
depends_on: Union[str, Sequence[str], None] = None


def upgrade() -> None:
    op.add_column(
        'service_applications',
        sa.Column('tracking_id', sa.String(length=50), nullable=True)
    )
    op.create_unique_constraint(
        'uq_applications_tracking_id',
        'service_applications',
        ['tracking_id']
    )
    op.create_index(
        'idx_applications_tracking_id',
        'service_applications',
        ['tracking_id'],
        unique=True
    )


def downgrade() -> None:
    op.drop_index('idx_applications_tracking_id', table_name='service_applications')
    op.drop_constraint('uq_applications_tracking_id', 'service_applications', type_='unique')
    op.drop_column('service_applications', 'tracking_id')
