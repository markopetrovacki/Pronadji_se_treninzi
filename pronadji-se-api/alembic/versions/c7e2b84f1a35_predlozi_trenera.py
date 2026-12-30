"""predlozi trenera, trening uz termin i sklonjeni gotovi treninzi

Revision ID: c7e2b84f1a35
Revises: a1c4f2d97b60
Create Date: 2026-12-29 15:30:00.000000

"""
from typing import Sequence, Union

from alembic import op
import sqlalchemy as sa


# revision identifiers, used by Alembic.
revision: str = 'c7e2b84f1a35'
down_revision: Union[str, Sequence[str], None] = 'a1c4f2d97b60'
branch_labels: Union[str, Sequence[str], None] = None
depends_on: Union[str, Sequence[str], None] = None


def upgrade() -> None:
    """Upgrade schema."""
    op.execute("ALTER TYPE workout_status ADD VALUE IF NOT EXISTS 'proposed' BEFORE 'planned'")
    op.add_column('workouts', sa.Column('created_by', sa.BigInteger(), nullable=True))
    op.create_foreign_key(
        op.f('fk_workouts_created_by_users'), 'workouts', 'users', ['created_by'], ['id'], ondelete='SET NULL'
    )
    op.create_table(
        'hidden_templates',
        sa.Column('user_id', sa.BigInteger(), nullable=False),
        sa.Column('template_id', sa.BigInteger(), nullable=False),
        sa.ForeignKeyConstraint(['template_id'], ['workout_templates.id'], name=op.f('fk_hidden_templates_template_id_workout_templates'), ondelete='CASCADE'),
        sa.ForeignKeyConstraint(['user_id'], ['users.id'], name=op.f('fk_hidden_templates_user_id_users'), ondelete='CASCADE'),
        sa.PrimaryKeyConstraint('user_id', 'template_id', name=op.f('pk_hidden_templates')),
    )


def downgrade() -> None:
    """Downgrade schema. Vrednost 'proposed' ostaje u tipu, jer Postgres ne ume da je ukloni."""
    op.execute("DELETE FROM workouts WHERE status::text = 'proposed'")
    op.drop_table('hidden_templates')
    op.drop_constraint(op.f('fk_workouts_created_by_users'), 'workouts', type_='foreignkey')
    op.drop_column('workouts', 'created_by')
