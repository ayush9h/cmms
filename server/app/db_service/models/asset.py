import datetime as dt

from sqlalchemy import DateTime
from sqlmodel import Field, SQLModel


class Asset(SQLModel, table=True):
    __tablename__ = "assets"

    id: str = Field(primary_key=True, max_length=20)
    sno: int
    name: str = Field(max_length=80)
    area: str = Field(index=True, max_length=60)
    oem: str = Field(max_length=60)
    installed: dt.date
    application: str = Field(max_length=60)
    cls: str = Field(max_length=40)
    run_rate: float | None = None
    # soft delete: the row stays so its history keeps its machine
    deleted_at: dt.datetime | None = Field(
        default=None, sa_type=DateTime(timezone=True)
    )
