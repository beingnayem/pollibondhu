"""add_union_payment_settings

Revision ID: mdf2de60f7f0
Revises: ldf2de60f6f9
Create Date: 2026-08-27 02:41:00

"""
from typing import Sequence, Union

from alembic import op
import sqlalchemy as sa


# revision identifiers, used by Alembic.
revision: str = 'mdf2de60f7f0'
down_revision: Union[str, Sequence[str], None] = 'ldf2de60f6f9'
branch_labels: Union[str, Sequence[str], None] = None
depends_on: Union[str, Sequence[str], None] = None


def upgrade() -> None:
    op.add_column(
        'unions',
        sa.Column('payment_instructions', sa.String(length=500), nullable=True)
    )
    op.add_column(
        'unions',
        sa.Column('payment_screenshot_required', sa.Boolean(), server_default='0', nullable=False)
    )


def downgrade() -> None:
    op.drop_column('unions', 'payment_screenshot_required')
    op.drop_column('unions', 'payment_instructions')
