"""alter_complaint_status_workflow

Revision ID: ddf2de60f6f1
Revises: cdf2de60f6f0
Create Date: 2026-08-27 00:28:00

"""
from typing import Sequence, Union

from alembic import op
import sqlalchemy as sa


# revision identifiers, used by Alembic.
revision: str = 'ddf2de60f6f1'
down_revision: Union[str, Sequence[str], None] = 'cdf2de60f6f0'
branch_labels: Union[str, Sequence[str], None] = None
depends_on: Union[str, Sequence[str], None] = None


def upgrade() -> None:
    with op.batch_alter_table('complaints', schema=None) as batch_op:
        batch_op.alter_column('status', server_default='SUBMITTED')


def downgrade() -> None:
    with op.batch_alter_table('complaints', schema=None) as batch_op:
        batch_op.alter_column('status', server_default='Received')
