"""create_service_fields

Revision ID: fdf2de60f6f3
Revises: edf2de60f6f2
Create Date: 2026-08-27 00:40:00

"""
from typing import Sequence, Union

from alembic import op
import sqlalchemy as sa
from sqlalchemy.dialects import postgresql


# revision identifiers, used by Alembic.
revision: str = 'fdf2de60f6f3'
down_revision: Union[str, Sequence[str], None] = 'edf2de60f6f2'
branch_labels: Union[str, Sequence[str], None] = None
depends_on: Union[str, Sequence[str], None] = None


def upgrade() -> None:
    # Create service_fields table
    op.create_table(
        'service_fields',
        sa.Column('id', postgresql.UUID(as_uuid=True), nullable=False),
        sa.Column('form_id', postgresql.UUID(as_uuid=True), nullable=False),
        sa.Column('name', sa.String(length=100), nullable=False),
        sa.Column('label_en', sa.String(length=150), nullable=False),
        sa.Column('label_bn', sa.String(length=150), nullable=False),
        sa.Column('field_type', sa.String(length=30), nullable=False),
        sa.Column('is_required', sa.Boolean(), nullable=False, server_default=sa.text('false')),
        sa.Column('options', sa.JSON().with_variant(postgresql.JSONB(), "postgresql"), nullable=True),
        sa.Column('placeholder_en', sa.String(length=150), nullable=True),
        sa.Column('placeholder_bn', sa.String(length=150), nullable=True),
        sa.Column('order', sa.Integer(), nullable=False, server_default='0'),
        sa.ForeignKeyConstraint(['form_id'], ['service_forms.id'], ondelete='CASCADE'),
        sa.PrimaryKeyConstraint('id')
    )


def downgrade() -> None:
    op.drop_table('service_fields')
