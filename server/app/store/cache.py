import asyncio
import datetime as dt

from sqlalchemy import update
from sqlalchemy.exc import IntegrityError

from app.db_service.db import async_session_maker, engine
from app.db_service.models import Asset, Breakdown, PmTask, PpcEntry, Rejection
from app.store import frames


class Store:
    """Every table held as a shaped pandas frame, reloaded in full after each write."""

    def __init__(self):
        self.lock = asyncio.Lock()

    async def refresh(self):
        async with engine.connect() as conn:
            a, b, r, p, t = await conn.run_sync(frames.load_frames)
        a = frames.prepare_assets(a)
        names = a[["id", "area", "name"]]
        b = frames.prepare_breakdowns(b, names)
        r = frames.prepare_rejections(r, names)
        first, end = frames.period(b)
        a["age"] = frames.age(a, end)

        self.assets, self.start, self.end = a, first.replace(day=1), end
        # `assets` keeps soft-deleted rows for history; `active` is the live register
        self.active = a[a["deleted_at"].isna()]
        self.breakdowns = b[frames.BREAKDOWN_COLS].reset_index(drop=True)
        self.rejections = r[frames.REJECTION_COLS].reset_index(drop=True)
        self.ppc_entries = p = frames.prepare_ppc(p, names)
        self.ppc = frames.ppc_slots(p, b, r)
        self.pm = frames.prepare_pm(t, names)

    def next_asset_id(self):
        nums = self.assets["id"].str.extract(r"(\d+)$")[0].dropna().astype(int)
        return f"AST-{(nums.max() if len(nums) else 0) + 1:03d}"

    def has_asset(self, asset_id):
        return asset_id.upper() in set(self.assets["id"].str.upper())

    def asset(self, asset_id):
        rows = self.active[self.active["id"] == asset_id]
        return None if rows.empty else rows.iloc[0]

    async def insert(self, row):
        async with async_session_maker() as session:
            session.add(row)
            await session.commit()
        await self.refresh()

    def _cap(self, frame, limit: int | None):
        """Guard a row cap. Called inside self.lock and before the insert, so two
        concurrent writes can't both slip past it."""
        if limit is not None and len(frame) >= limit:
            raise PermissionError(limit)

    async def add_asset(self, record: dict, limit: int | None = None):
        async with self.lock:
            self._cap(self.active, limit)
            if self.has_asset(record["id"]):
                raise KeyError(record["id"])
            sno = int(self.assets["sno"].max()) + 1 if len(self.assets) else 1
            try:
                await self.insert(Asset.model_validate({**record, "sno": sno}))
            except IntegrityError as e:
                raise KeyError(record["id"]) from e

    async def update_asset(self, old_id: str, record: dict):
        """Edit an asset. The id is a FK target, so a rename repoints children first."""
        async with self.lock:
            new_id = record["id"]
            if new_id != old_id and self.has_asset(new_id):
                raise KeyError(new_id)
            async with async_session_maker() as session:
                row = await session.get(Asset, old_id)
                if row is None or row.deleted_at is not None:
                    # not LookupError: KeyError subclasses it, and callers tell them apart
                    raise ValueError(old_id)
                if new_id == old_id:
                    for key, value in record.items():
                        setattr(row, key, value)
                else:
                    # one transaction: add the new row, move children onto it, drop the old
                    session.add(Asset.model_validate({**record, "sno": row.sno}))
                    await session.flush()
                    for model in (Breakdown, Rejection, PpcEntry, PmTask):
                        await session.execute(
                            update(model)
                            .where(model.asset_id == old_id)
                            .values(asset_id=new_id)
                        )
                    await session.delete(row)
                await session.commit()
            await self.refresh()

    async def delete_asset(self, asset_id: str):
        """Soft delete. Breakdowns, rejections and PPC keep pointing at the row."""
        async with self.lock:
            async with async_session_maker() as session:
                row = await session.get(Asset, asset_id)
                if row is None or row.deleted_at is not None:
                    raise ValueError(asset_id)
                row.deleted_at = dt.datetime.now(dt.UTC)
                await session.commit()
            await self.refresh()

    async def add_breakdown(self, record: dict, limit: int | None = None):
        async with self.lock:
            self._cap(self.breakdowns, limit)
            await self.insert(Breakdown(**record))

    async def add_rejection(self, record: dict, limit: int | None = None):
        async with self.lock:
            self._cap(self.rejections, limit)
            await self.insert(Rejection(**record))

    async def add_ppc(self, record: dict, limit: int | None = None):
        async with self.lock:
            # ppc_entries is the stored rows; self.ppc is the derived slot view
            self._cap(self.ppc_entries, limit)
            await self.insert(PpcEntry(**record))

    async def add_pm(self, record: dict, limit: int | None = None):
        async with self.lock:
            self._cap(self.pm, limit)
            await self.insert(PmTask(**record))

    async def complete_pm(self, entry_id: int, record: dict):
        """Close a task; a recurring one schedules its next due date in the same commit."""
        async with self.lock:
            async with async_session_maker() as session:
                row = await session.get(PmTask, entry_id)
                if row is None:
                    raise KeyError(entry_id)
                if row.done is not None:
                    raise ValueError(entry_id)
                for key, value in record.items():
                    setattr(row, key, value)
                if row.every_days:
                    session.add(
                        PmTask(
                            asset_id=row.asset_id,
                            title=row.title,
                            due=row.due + dt.timedelta(days=row.every_days),
                            every_days=row.every_days,
                            est_hours=row.est_hours,
                            entered_by=row.entered_by,
                        )
                    )
                await session.commit()
            await self.refresh()

    async def update(self, model, entry_id: int, record: dict):
        async with self.lock:
            async with async_session_maker() as session:
                row = await session.get(model, entry_id)
                if row is None:
                    raise KeyError(entry_id)
                for key, value in record.items():
                    setattr(row, key, value)
                await session.commit()
            await self.refresh()
