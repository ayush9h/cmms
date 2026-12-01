from typing import Sequence, Union

import sqlalchemy as sa

from alembic import op

revision: str = "a9d5e1c7f3b8"
down_revision: Union[str, Sequence[str], None] = "f3c8d6b0e4a2"
branch_labels: Union[str, Sequence[str], None] = None
depends_on: Union[str, Sequence[str], None] = None

# Planned maintenance tasks plus breakdown cost and spare-part need: the inputs
# for PM compliance, schedule compliance, planned ratio, backlog, cost/unit, SPA%.


def upgrade() -> None:
    op.create_table(
        "pm_tasks",
        sa.Column("id", sa.Integer(), primary_key=True),
        sa.Column("asset_id", sa.String(20), sa.ForeignKey("assets.id"), nullable=False),
        sa.Column("title", sa.String(120), nullable=False),
        sa.Column("due", sa.Date(), nullable=False),
        sa.Column("every_days", sa.Integer(), nullable=True),
        sa.Column("est_hours", sa.Float(), nullable=False),
        sa.Column("done", sa.Date(), nullable=True),
        sa.Column("actual_hours", sa.Float(), nullable=True),
        sa.Column("cost", sa.Float(), nullable=False, server_default="0"),
        sa.Column("entered_by", sa.String(120), nullable=False, server_default=""),
        sa.Column("created_at", sa.DateTime(timezone=True), nullable=False),
    )
    op.create_index("ix_pm_tasks_asset_id", "pm_tasks", ["asset_id"])
    op.create_index("ix_pm_tasks_due", "pm_tasks", ["due"])
    op.add_column(
        "breakdowns", sa.Column("cost", sa.Float(), nullable=False, server_default="0")
    )
    op.add_column(
        "breakdowns",
        sa.Column("parts_needed", sa.Boolean(), nullable=False, server_default=sa.false()),
    )


def downgrade() -> None:
    op.drop_column("breakdowns", "parts_needed")
    op.drop_column("breakdowns", "cost")
    op.drop_index("ix_pm_tasks_due", "pm_tasks")
    op.drop_index("ix_pm_tasks_asset_id", "pm_tasks")
    op.drop_table("pm_tasks")
