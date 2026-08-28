"""create_service_forms

Revision ID: edf2de60f6f2
Revises: ddf2de60f6f1
Create Date: 2026-08-27 00:35:00

"""
from typing import Sequence, Union

from alembic import op
import sqlalchemy as sa
from sqlalchemy.dialects import postgresql


# revision identifiers, used by Alembic.
revision: str = 'edf2de60f6f2'
down_revision: Union[str, Sequence[str], None] = 'ddf2de60f6f1'
branch_labels: Union[str, Sequence[str], None] = None
depends_on: Union[str, Sequence[str], None] = None


def upgrade() -> None:
    # Create service_forms table
    op.create_table(
        'service_forms',
        sa.Column('id', postgresql.UUID(as_uuid=True), nullable=False),
        sa.Column('union_id', postgresql.UUID(as_uuid=True), nullable=False),
        sa.Column('title_en', sa.String(length=150), nullable=False),
        sa.Column('title_bn', sa.String(length=150), nullable=False),
        sa.Column('fee_amount', sa.Numeric(precision=10, scale=2), nullable=False, server_default='0.00'),
        sa.Column('schema_definition', sa.JSON().with_variant(postgresql.JSONB(), "postgresql"), nullable=False),
        sa.Column('is_active', sa.Boolean(), nullable=False, server_default=sa.text('true')),
        sa.Column('created_at', sa.DateTime(timezone=True), server_default=sa.text('now()'), nullable=False),
        sa.ForeignKeyConstraint(['union_id'], ['unions.id'], ondelete='CASCADE'),
        sa.PrimaryKeyConstraint('id')
    )


def downgrade() -> None:
    op.drop_table('service_forms')
