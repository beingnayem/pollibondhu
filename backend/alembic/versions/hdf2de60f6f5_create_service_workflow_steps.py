"""create_service_workflow_steps

Revision ID: hdf2de60f6f5
Revises: gdf2de60f6f4
Create Date: 2026-08-27 00:47:00

"""
from typing import Sequence, Union

from alembic import op
import sqlalchemy as sa
from sqlalchemy.dialects import postgresql


# revision identifiers, used by Alembic.
revision: str = 'hdf2de60f6f5'
down_revision: Union[str, Sequence[str], None] = 'gdf2de60f6f4'
branch_labels: Union[str, Sequence[str], None] = None
depends_on: Union[str, Sequence[str], None] = None


def upgrade() -> None:
    # Create service_workflow_steps table
    op.create_table(
        'service_workflow_steps',
        sa.Column('id', postgresql.UUID(as_uuid=True), nullable=False),
        sa.Column('form_id', postgresql.UUID(as_uuid=True), nullable=False),
        sa.Column('step_number', sa.Integer(), nullable=False),
        sa.Column('name_en', sa.String(length=150), nullable=False),
        sa.Column('name_bn', sa.String(length=150), nullable=False),
        sa.Column('responsible_role', sa.String(length=50), nullable=False),
        sa.Column('description_en', sa.Text(), nullable=True),
        sa.Column('description_bn', sa.Text(), nullable=True),
        sa.ForeignKeyConstraint(['form_id'], ['service_forms.id'], ondelete='CASCADE'),
        sa.PrimaryKeyConstraint('id')
    )


def downgrade() -> None:
    op.drop_table('service_workflow_steps')
