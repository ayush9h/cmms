from typing import Sequence, Union

import sqlalchemy as sa

from alembic import op

revision: str = "f3c8d6b0e4a2"
down_revision: Union[str, Sequence[str], None] = "e2b7c5a9d3f1"
branch_labels: Union[str, Sequence[str], None] = None
depends_on: Union[str, Sequence[str], None] = None

# e2b7c5a9d3f1 created deleted_at without a time zone; every other timestamp
# here (created_at on breakdowns, rejections, ppc_entries) is timestamptz, and
# the app writes aware UTC. Any value already stored was written as UTC.


def upgrade() -> None:
    op.alter_column(
        "assets",
        "deleted_at",
        type_=sa.DateTime(timezone=True),
        postgresql_using="deleted_at AT TIME ZONE 'UTC'",
    )


def downgrade() -> None:
    op.alter_column(
        "assets",
        "deleted_at",
        type_=sa.DateTime(),
        postgresql_using="deleted_at AT TIME ZONE 'UTC'",
    )
