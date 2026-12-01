from datetime import date

from pydantic import Field, field_validator

from app.schemas.base import AssetId, Strict


class PmIn(Strict):
    asset_id: AssetId
    title: str = Field(min_length=2, max_length=120)
    due: date
    every_days: int | None = Field(None, ge=1, le=3650)
    est_hours: float = Field(gt=0, le=1000)


class PmDoneIn(Strict):
    done: date
    actual_hours: float = Field(ge=0, le=1000)
    cost: float = Field(0, ge=0)

    @field_validator("done")
    @classmethod
    def not_future(cls, v):
        if v > date.today():
            raise ValueError("Completion date can't be in the future.")
        return v
