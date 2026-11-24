from typing import Sequence, Union

import sqlalchemy as sa

from alembic import op

revision: str = "e2b7c5a9d3f1"
down_revision: Union[str, Sequence[str], None] = "d1a6c4f8b3e2"
branch_labels: Union[str, Sequence[str], None] = None
depends_on: Union[str, Sequence[str], None] = None

# Deleting an asset only stamps this column. Breakdowns, rejections and PPC
# entries reference assets.id, so the row must stay for their history.


def upgrade() -> None:
    op.add_column("assets", sa.Column("deleted_at", sa.DateTime(), nullable=True))


def downgrade() -> None:
    # soft-deleted assets come back as live ones; nothing else is lost
    op.drop_column("assets", "deleted_at")
