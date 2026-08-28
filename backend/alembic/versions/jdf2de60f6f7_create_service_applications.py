"""create_service_applications

Revision ID: jdf2de60f6f7
Revises: idf2de60f6f6
Create Date: 2026-08-27 00:53:00

"""
from typing import Sequence, Union

from alembic import op
import sqlalchemy as sa
from sqlalchemy.dialects import postgresql


# revision identifiers, used by Alembic.
revision: str = 'jdf2de60f6f7'
down_revision: Union[str, Sequence[str], None] = 'idf2de60f6f6'
branch_labels: Union[str, Sequence[str], None] = None
depends_on: Union[str, Sequence[str], None] = None


def upgrade() -> None:
    # Create service_applications table
    op.create_table(
        'service_applications',
        sa.Column('id', postgresql.UUID(as_uuid=True), nullable=False),
        sa.Column('union_id', postgresql.UUID(as_uuid=True), nullable=False),
        sa.Column('citizen_id', postgresql.UUID(as_uuid=True), nullable=False),
        sa.Column('form_id', postgresql.UUID(as_uuid=True), nullable=False),
        sa.Column('current_status', sa.String(length=50), nullable=False, server_default='Submitted'),
        sa.Column('submitted_values', postgresql.JSONB(astext_type=sa.Text()), nullable=False),
        sa.Column('schema_snapshot', postgresql.JSONB(astext_type=sa.Text()), nullable=False),
        sa.Column('assigned_officer_id', postgresql.UUID(as_uuid=True), nullable=True),
        sa.Column('created_at', sa.DateTime(timezone=True), server_default=sa.text('now()'), nullable=False),
        sa.Column('updated_at', sa.DateTime(timezone=True), server_default=sa.text('now()'), nullable=False),
        sa.ForeignKeyConstraint(['union_id'], ['unions.id'], ondelete='CASCADE'),
        sa.ForeignKeyConstraint(['citizen_id'], ['users.id'], ondelete='RESTRICT'),
        sa.ForeignKeyConstraint(['form_id'], ['service_forms.id'], ondelete='RESTRICT'),
        sa.ForeignKeyConstraint(['assigned_officer_id'], ['users.id'], ondelete='SET NULL'),
        sa.PrimaryKeyConstraint('id')
    )

    # Create application_status_history table
    op.create_table(
        'application_status_history',
        sa.Column('id', postgresql.UUID(as_uuid=True), nullable=False),
        sa.Column('application_id', postgresql.UUID(as_uuid=True), nullable=False),
        sa.Column('old_status', sa.String(length=50), nullable=True),
        sa.Column('new_status', sa.String(length=50), nullable=False),
        sa.Column('comment', sa.Text(), nullable=True),
        sa.Column('changed_by', postgresql.UUID(as_uuid=True), nullable=False),
        sa.Column('changed_at', sa.DateTime(timezone=True), server_default=sa.text('now()'), nullable=False),
        sa.ForeignKeyConstraint(['application_id'], ['service_applications.id'], ondelete='CASCADE'),
        sa.ForeignKeyConstraint(['changed_by'], ['users.id'], ondelete='RESTRICT'),
        sa.PrimaryKeyConstraint('id')
    )


def downgrade() -> None:
    op.drop_table('application_status_history')
    op.drop_table('service_applications')
