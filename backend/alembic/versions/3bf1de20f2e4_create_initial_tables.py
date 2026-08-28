"""create_initial_tables

Revision ID: 3bf1de20f2e4
Revises: 
Create Date: 2026-08-26 13:18:45.237798

"""
from typing import Sequence, Union

from alembic import op
import sqlalchemy as sa


# revision identifiers, used by Alembic.
revision: str = '3bf1de20f2e4'
down_revision: Union[str, Sequence[str], None] = None
branch_labels: Union[str, Sequence[str], None] = None
depends_on: Union[str, Sequence[str], None] = None


def upgrade() -> None:
    # 1. Create unions table
    op.create_table(
        'unions',
        sa.Column('id', sa.dialects.postgresql.UUID(as_uuid=True), nullable=False),
        sa.Column('name_en', sa.String(length=100), nullable=False),
        sa.Column('name_bn', sa.String(length=100), nullable=False),
        sa.Column('upazila', sa.String(length=100), nullable=False),
        sa.Column('district', sa.String(length=100), nullable=False),
        sa.Column('bkash_number', sa.String(length=15), nullable=True),
        sa.Column('nagad_number', sa.String(length=15), nullable=True),
        sa.Column('latitude', sa.Numeric(precision=9, scale=6), nullable=True),
        sa.Column('longitude', sa.Numeric(precision=9, scale=6), nullable=True),
        sa.Column('created_at', sa.DateTime(timezone=True), server_default=sa.text('now()'), nullable=False),
        sa.PrimaryKeyConstraint('id')
    )

    # 2. Create users table
    op.create_table(
        'users',
        sa.Column('id', sa.dialects.postgresql.UUID(as_uuid=True), nullable=False),
        sa.Column('union_id', sa.dialects.postgresql.UUID(as_uuid=True), nullable=False),
        sa.Column('phone', sa.String(length=15), nullable=False),
        sa.Column('password_hash', sa.String(length=255), nullable=False),
        sa.Column('role', sa.String(length=30), nullable=False),
        sa.Column('is_blocked', sa.Boolean(), nullable=False, server_default=sa.text('false')),
        sa.Column('created_at', sa.DateTime(timezone=True), server_default=sa.text('now()'), nullable=False),
        sa.ForeignKeyConstraint(['union_id'], ['unions.id'], ondelete='RESTRICT'),
        sa.PrimaryKeyConstraint('id'),
        sa.CheckConstraint(
            "role IN ('Citizen', 'SuperAdmin', 'UnionAdmin', 'ServiceOfficer', 'AgricultureOfficer', 'Moderator', 'ContentManager')",
            name='check_user_role'
        )
    )
    op.create_index(op.f('ix_users_phone'), 'users', ['phone'], unique=True)

    # 3. Create profiles table
    op.create_table(
        'profiles',
        sa.Column('id', sa.dialects.postgresql.UUID(as_uuid=True), nullable=False),
        sa.Column('user_id', sa.dialects.postgresql.UUID(as_uuid=True), nullable=False),
        sa.Column('full_name_en', sa.String(length=100), nullable=False),
        sa.Column('full_name_bn', sa.String(length=100), nullable=False),
        sa.Column('nid', sa.String(length=20), nullable=True),
        sa.Column('brn', sa.String(length=20), nullable=True),
        sa.Column('date_of_birth', sa.Date(), nullable=False),
        sa.Column('ward_number', sa.Integer(), nullable=False),
        sa.Column('village', sa.String(length=100), nullable=False),
        sa.Column('profile_picture_url', sa.String(length=255), nullable=True),
        sa.Column('created_at', sa.DateTime(timezone=True), server_default=sa.text('now()'), nullable=False),
        sa.ForeignKeyConstraint(['user_id'], ['users.id'], ondelete='CASCADE'),
        sa.PrimaryKeyConstraint('id'),
        sa.UniqueConstraint('user_id')
    )
    op.create_index(op.f('ix_profiles_nid'), 'profiles', ['nid'], unique=True)
    op.create_index(op.f('ix_profiles_brn'), 'profiles', ['brn'], unique=True)


def downgrade() -> None:
    op.drop_index(op.f('ix_profiles_brn'), table_name='profiles')
    op.drop_index(op.f('ix_profiles_nid'), table_name='profiles')
    op.drop_table('profiles')
    op.drop_index(op.f('ix_users_phone'), table_name='users')
    op.drop_table('users')
    op.drop_table('unions')
