"""alter_payment_status_constraint

Revision ID: ndf2de60f7f1
Revises: mdf2de60f7f0
Create Date: 2026-08-27 03:15:00

"""
from typing import Sequence, Union

from alembic import op
import sqlalchemy as sa


# revision identifiers, used by Alembic.
revision: str = 'ndf2de60f7f1'
down_revision: Union[str, Sequence[str], None] = 'mdf2de60f7f0'
branch_labels: Union[str, Sequence[str], None] = None
depends_on: Union[str, Sequence[str], None] = None


def upgrade() -> None:
    # Drop constraint
    op.drop_constraint('check_payment_status', 'payments', type_='check')
    # Add new constraint supporting uppercase VERIFIED and REJECTED
    op.create_check_constraint(
        'check_payment_status',
        'payments',
        "status IN ('Pending', 'Verified', 'Rejected', 'VERIFIED', 'REJECTED')"
    )


def downgrade() -> None:
    # Drop constraint
    op.drop_constraint('check_payment_status', 'payments', type_='check')
    # Add original constraint
    op.create_check_constraint(
        'check_payment_status',
        'payments',
        "status IN ('Pending', 'Verified', 'Rejected')"
    )
