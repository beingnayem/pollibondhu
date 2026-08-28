"""add_processing_time_to_service_forms

Revision ID: idf2de60f6f6
Revises: hdf2de60f6f5
Create Date: 2026-08-27 00:48:00

"""
from typing import Sequence, Union

from alembic import op
import sqlalchemy as sa


# revision identifiers, used by Alembic.
revision: str = 'idf2de60f6f6'
down_revision: Union[str, Sequence[str], None] = 'hdf2de60f6f5'
branch_labels: Union[str, Sequence[str], None] = None
depends_on: Union[str, Sequence[str], None] = None


def upgrade() -> None:
    # Add processing_time column in service_forms
    with op.batch_alter_table('service_forms', schema=None) as batch_op:
        batch_op.add_column(sa.Column('processing_time', sa.String(length=100), nullable=True))


def downgrade() -> None:
    with op.batch_alter_table('service_forms', schema=None) as batch_op:
        batch_op.drop_column('processing_time')
