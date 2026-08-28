"""drop union_id columns

Revision ID: dfabbb0ab429
Revises: ndf2de60f7f1
Create Date: 2026-08-27 10:42:59.689084

"""
from typing import Sequence, Union

from alembic import op
import sqlalchemy as sa


# revision identifiers, used by Alembic.
revision: str = 'dfabbb0ab429'
down_revision: Union[str, Sequence[str], None] = 'ndf2de60f7f1'
branch_labels: Union[str, Sequence[str], None] = None
depends_on: Union[str, Sequence[str], None] = None


def upgrade() -> None:
    # Drop foreign keys
    op.drop_constraint('users_union_id_fkey', 'users', type_='foreignkey')
    op.drop_constraint('service_forms_union_id_fkey', 'service_forms', type_='foreignkey')
    op.drop_constraint('service_applications_union_id_fkey', 'service_applications', type_='foreignkey')
    op.drop_constraint('complaints_union_id_fkey', 'complaints', type_='foreignkey')

    # Drop columns
    op.drop_column('users', 'union_id')
    op.drop_column('service_forms', 'union_id')
    op.drop_column('service_applications', 'union_id')
    op.drop_column('complaints', 'union_id')


def downgrade() -> None:
    # Add columns
    op.add_column('complaints', sa.Column('union_id', sa.UUID(), nullable=True))
    op.add_column('service_applications', sa.Column('union_id', sa.UUID(), nullable=True))
    op.add_column('service_forms', sa.Column('union_id', sa.UUID(), nullable=True))
    op.add_column('users', sa.Column('union_id', sa.UUID(), nullable=True))

    # Add foreign keys
    op.create_foreign_key('complaints_union_id_fkey', 'complaints', 'unions', ['union_id'], ['id'], ondelete='CASCADE')
    op.create_foreign_key('service_applications_union_id_fkey', 'service_applications', 'unions', ['union_id'], ['id'], ondelete='CASCADE')
    op.create_foreign_key('service_forms_union_id_fkey', 'service_forms', 'unions', ['union_id'], ['id'], ondelete='CASCADE')
    op.create_foreign_key('users_union_id_fkey', 'users', 'unions', ['union_id'], ['id'], ondelete='RESTRICT')
