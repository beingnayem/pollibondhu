"""create_payments

Revision ID: ldf2de60f6f9
Revises: kdf2de60f6f8
Create Date: 2026-08-27 02:36:00

"""
from typing import Sequence, Union

from alembic import op
import sqlalchemy as sa
from sqlalchemy.dialects import postgresql

# revision identifiers, used by Alembic.
revision: str = 'ldf2de60f6f9'
down_revision: Union[str, Sequence[str], None] = 'kdf2de60f6f8'
branch_labels: Union[str, Sequence[str], None] = None
depends_on: Union[str, Sequence[str], None] = None


def upgrade() -> None:
    # 1. Create table 'payments'
    op.create_table(
        'payments',
        sa.Column('id', postgresql.UUID(as_uuid=True), nullable=False),
        sa.Column('application_id', postgresql.UUID(as_uuid=True), nullable=False),
        sa.Column('method', sa.String(length=50), nullable=False),
        sa.Column('amount', sa.Numeric(precision=10, scale=2), nullable=False),
        sa.Column('transaction_id', sa.String(length=100), nullable=False),
        sa.Column('screenshot_url', sa.String(length=255), nullable=True),
        sa.Column('status', sa.String(length=50), server_default='Pending', nullable=False),
        sa.Column('submitted_at', sa.DateTime(timezone=True), server_default=sa.text('now()'), nullable=False),
        sa.Column('verified_at', sa.DateTime(timezone=True), nullable=True),
        sa.Column('verified_by', postgresql.UUID(as_uuid=True), nullable=True),
        sa.Column('rejection_reason', sa.Text(), nullable=True),
        sa.CheckConstraint("status IN ('Pending', 'Verified', 'Rejected')", name='check_payment_status'),
        sa.ForeignKeyConstraint(['application_id'], ['service_applications.id'], ondelete='CASCADE'),
        sa.ForeignKeyConstraint(['verified_by'], ['users.id'], ondelete='RESTRICT'),
        sa.PrimaryKeyConstraint('id')
    )
    # 2. Create index on transaction_id
    op.create_index('idx_payments_transaction_id', 'payments', ['transaction_id'], unique=True)


def downgrade() -> None:
    op.drop_index('idx_payments_transaction_id', table_name='payments')
    op.drop_table('payments')
