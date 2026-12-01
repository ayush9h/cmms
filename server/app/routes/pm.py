from fastapi import APIRouter, Depends, HTTPException

from app import analytics
from app.auth import current_user, free_limit, over_limit
from app.db_service.models import PmTask
from app.routes.deps import PAGE, PAGE_SIZE, SEARCH, found, many, store
from app.schemas import PmDoneIn, PmIn
from app.store import Store

router = APIRouter(prefix="/pm")


def pm_record(body: PmIn, s: Store):
    if s.asset(body.asset_id) is None:
        raise HTTPException(422, f"{body.asset_id} is not in the asset register.")
    return body.model_dump()


@router.get("")
def list_pm(
    q: str | None = SEARCH,
    area: list[str] = many(),
    asset: list[str] = many(),
    open: bool = True,
    page: int = PAGE,
    page_size: int = PAGE_SIZE,
    s: Store = Depends(store),
    _=Depends(current_user),
):
    return analytics.pm_page(s, q, area, asset, open, page, page_size)


@router.get("/{entry_id:int}")
def get_pm(entry_id: int, s: Store = Depends(store), _=Depends(current_user)):
    return found(analytics.entry(s.pm, entry_id, analytics.pm_item))


@router.post("", status_code=201)
async def create_pm(body: PmIn, s: Store = Depends(store), user=Depends(current_user)):
    record = pm_record(body, s)
    limit = free_limit(user, "PM tasks")
    try:
        await s.add_pm({**record, "entered_by": f"{user['id']} {user['name']}"}, limit)
    except PermissionError:
        raise over_limit("PM tasks", limit)
    return {"asset_id": body.asset_id, "due": body.due.isoformat()}


@router.put("/{entry_id:int}")
async def update_pm(
    entry_id: int, body: PmIn, s: Store = Depends(store), _=Depends(current_user)
):
    record = pm_record(body, s)
    try:
        await s.update(PmTask, entry_id, record)
    except KeyError:
        found(None)
    return {"asset_id": body.asset_id, "due": body.due.isoformat()}


@router.post("/{entry_id:int}/done")
async def complete_pm(
    entry_id: int, body: PmDoneIn, s: Store = Depends(store), _=Depends(current_user)
):
    try:
        await s.complete_pm(entry_id, body.model_dump())
    except KeyError:
        found(None)
    except ValueError:
        raise HTTPException(409, "That task is already marked done.")
    return {"entry_id": entry_id, "done": body.done.isoformat()}
