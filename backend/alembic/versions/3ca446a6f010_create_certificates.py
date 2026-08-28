"""create_certificates

Revision ID: 3ca446a6f010
Revises: dfabbb0ab429
Create Date: 2026-08-27 05:18:25.397064

"""
from typing import Sequence, Union

from alembic import op
import sqlalchemy as sa


# revision identifiers, used by Alembic.
revision: str = '3ca446a6f010'
down_revision: Union[str, Sequence[str], None] = 'dfabbb0ab429'
branch_labels: Union[str, Sequence[str], None] = None
depends_on: Union[str, Sequence[str], None] = None


def upgrade() -> None:
    # 1. Create sequence for certificate numbering (PostgreSQL only)
    bind = op.get_bind()
    if bind.dialect.name == "postgresql":
        op.execute("CREATE SEQUENCE certificate_number_seq START WITH 1 INCREMENT BY 1;")

    # 2. Add certificate_template to service_forms
    op.add_column('service_forms', sa.Column('certificate_template', sa.JSON(), nullable=True))

    # 3. Create certificates table
    op.create_table(
        'certificates',
        sa.Column('id', sa.UUID(), nullable=False),
        sa.Column('application_id', sa.UUID(), nullable=False),
        sa.Column('certificate_number', sa.String(length=50), nullable=False),
        sa.Column('verification_token', sa.String(length=100), nullable=False),
        sa.Column('issued_at', sa.DateTime(timezone=True), server_default=sa.text('now()'), nullable=False),
        sa.Column('issued_by_id', sa.UUID(), nullable=True),
        sa.Column('pdf_path', sa.String(length=255), nullable=True),
        sa.Column('qr_code_path', sa.String(length=255), nullable=True),
        sa.Column('is_active', sa.Boolean(), nullable=False, server_default=sa.text('true')),
        sa.Column('id_seq', sa.Integer(), sa.Identity(always=False, start=1, cycle=False), nullable=False),
        sa.PrimaryKeyConstraint('id'),
        sa.ForeignKeyConstraint(['application_id'], ['service_applications.id'], ondelete='CASCADE'),
        sa.ForeignKeyConstraint(['issued_by_id'], ['users.id'], ondelete='SET NULL'),
        sa.UniqueConstraint('application_id'),
        sa.UniqueConstraint('certificate_number'),
        sa.UniqueConstraint('verification_token'),
        sa.UniqueConstraint('id_seq')
    )
    op.create_index('idx_certificates_number', 'certificates', ['certificate_number'], unique=True)
    op.create_index('idx_certificates_token', 'certificates', ['verification_token'], unique=True)


def downgrade() -> None:
    op.drop_index('idx_certificates_token', table_name='certificates')
    op.drop_index('idx_certificates_number', table_name='certificates')
    op.drop_table('certificates')
    op.drop_column('service_forms', 'certificate_template')
    
    bind = op.get_bind()
    if bind.dialect.name == "postgresql":
        op.execute("DROP SEQUENCE IF EXISTS certificate_number_seq;")

