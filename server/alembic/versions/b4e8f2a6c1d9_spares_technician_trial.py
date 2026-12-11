from typing import Sequence, Union

import sqlalchemy as sa

from alembic import op

revision: str = "b4e8f2a6c1d9"
down_revision: Union[str, Sequence[str], None] = "a9d5e1c7f3b8"
branch_labels: Union[str, Sequence[str], None] = None
depends_on: Union[str, Sequence[str], None] = None

# Breakdowns record the spares used and who fixed the machine. Users get a
# creation date, which starts the free month; existing accounts start today.


def upgrade() -> None:
    op.add_column("breakdowns", sa.Column("spares_used", sa.String(300), nullable=False, server_default=""))
    op.add_column("breakdowns", sa.Column("technician", sa.String(80), nullable=False, server_default=""))
    op.add_column(
        "users",
        sa.Column("created_at", sa.DateTime(timezone=True), nullable=True, server_default=sa.func.now()),
    )


def downgrade() -> None:
    op.drop_column("users", "created_at")
    op.drop_column("breakdowns", "technician")
    op.drop_column("breakdowns", "spares_used")
