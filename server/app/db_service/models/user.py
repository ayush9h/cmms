import datetime as dt

from sqlalchemy import DateTime, func
from sqlmodel import Field, SQLModel


class User(SQLModel, table=True):
    __tablename__ = "users"

    id: str = Field(primary_key=True, max_length=20)  # login id, stored lowercase
    name: str = Field(max_length=80)
    email: str = Field(unique=True, max_length=120)
    role: str = Field(max_length=20)
    tier: str = Field(default="free", max_length=20)
    password_hash: str = Field(max_length=160)
    # starts the free month; see app.auth.free_limit
    created_at: dt.datetime | None = Field(
        default=None, sa_type=DateTime(timezone=True), sa_column_kwargs={"server_default": func.now()}
    )
