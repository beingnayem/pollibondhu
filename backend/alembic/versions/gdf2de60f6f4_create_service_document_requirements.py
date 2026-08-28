"""create_service_document_requirements

Revision ID: gdf2de60f6f4
Revises: fdf2de60f6f3
Create Date: 2026-08-27 00:45:00

"""
from typing import Sequence, Union

from alembic import op
import sqlalchemy as sa
from sqlalchemy.dialects import postgresql


# revision identifiers, used by Alembic.
revision: str = 'gdf2de60f6f4'
down_revision: Union[str, Sequence[str], None] = 'fdf2de60f6f3'
branch_labels: Union[str, Sequence[str], None] = None
depends_on: Union[str, Sequence[str], None] = None


def upgrade() -> None:
    # Create service_document_requirements table
    op.create_table(
        'service_document_requirements',
        sa.Column('id', postgresql.UUID(as_uuid=True), nullable=False),
        sa.Column('form_id', postgresql.UUID(as_uuid=True), nullable=False),
        sa.Column('name_en', sa.String(length=150), nullable=False),
        sa.Column('name_bn', sa.String(length=150), nullable=False),
        sa.Column('is_mandatory', sa.Boolean(), nullable=False, server_default=sa.text('true')),
        sa.Column('description_en', sa.Text(), nullable=True),
        sa.Column('description_bn', sa.Text(), nullable=True),
        sa.ForeignKeyConstraint(['form_id'], ['service_forms.id'], ondelete='CASCADE'),
        sa.PrimaryKeyConstraint('id')
    )


def downgrade() -> None:
    op.drop_table('service_document_requirements')
