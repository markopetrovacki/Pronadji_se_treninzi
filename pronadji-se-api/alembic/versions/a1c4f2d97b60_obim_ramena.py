"""obim ramena

Revision ID: a1c4f2d97b60
Revises: 755545ed5fce
Create Date: 2026-12-29 13:40:00.000000

"""
from typing import Sequence, Union

from alembic import op
import sqlalchemy as sa


# revision identifiers, used by Alembic.
revision: str = 'a1c4f2d97b60'
down_revision: Union[str, Sequence[str], None] = '755545ed5fce'
branch_labels: Union[str, Sequence[str], None] = None
depends_on: Union[str, Sequence[str], None] = None


def upgrade() -> None:
    """Upgrade schema."""
    op.add_column('body_measurements', sa.Column('shoulders_cm', sa.Numeric(precision=5, scale=1), nullable=True))


def downgrade() -> None:
    """Downgrade schema."""
    op.drop_column('body_measurements', 'shoulders_cm')
