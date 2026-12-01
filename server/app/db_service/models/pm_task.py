import datetime as dt

from sqlalchemy import DateTime
from sqlmodel import Field, SQLModel


class PmTask(SQLModel, table=True):
    """One planned maintenance job. A recurring one spawns its successor when done."""

    __tablename__ = "pm_tasks"

    id: int | None = Field(default=None, primary_key=True)
    asset_id: str = Field(foreign_key="assets.id", index=True, max_length=20)
    title: str = Field(max_length=120)
    due: dt.date = Field(index=True)
    every_days: int | None = None
    est_hours: float
    done: dt.date | None = None
    actual_hours: float | None = None
    cost: float = 0
    entered_by: str = Field(default="", max_length=120)
    created_at: dt.datetime = Field(
        default_factory=lambda: dt.datetime.now(dt.UTC), sa_type=DateTime(timezone=True)
    )
