import pandas as pd

from app.analytics import maint_figures

T = pd.Timestamp


def frames(pm_rows, bd_rows, pieces):
    pm = pd.DataFrame(
        pm_rows, columns=["due", "done", "est_hours", "actual_hours", "cost"]
    )
    pm["due"] = pd.to_datetime(pm["due"])
    pm["done"] = pd.to_datetime(pm["done"])
    bd = pd.DataFrame(bd_rows, columns=["minutes", "cost", "parts_needed", "spares"])
    return pm, bd, pd.DataFrame({"total_pieces": pieces})


def test_figures():
    pm, bd, ppc = frames(
        [
            ("2026-01-10", "2026-01-09", 2, 2, 100),  # on time
            ("2026-01-10", "2026-01-12", 2, 4, 0),  # late
            ("2026-01-20", None, 3, None, 0),  # overdue -> backlog
            ("2027-01-01", None, 5, None, 0),  # not due yet
        ],
        [(120, 50, True, 0), (60, 50, True, 30), (60, 0, False, 0)],
        [100, 100],
    )
    k = maint_figures(pm, bd, ppc, T("2026-02-01"))
    assert k["pm_pct"] == 33.3  # 1 of 3 due on time
    assert k["sc_pct"] == 66.7  # 2 of 3 due completed
    assert k["pmr_pct"] == 60.0  # 6 planned h / (6 + 4 repair h)
    assert k["backlog_h"] == 3
    assert k["cost_unit"] == 1.0  # (100 + 100) / 200
    assert k["spa_pct"] == 50.0


def test_empty_is_none():
    k = maint_figures(*frames([], [], []), T("2026-02-01"))
    assert k == {
        "pm_pct": None,
        "sc_pct": None,
        "pmr_pct": None,
        "backlog_h": 0,
        "cost_unit": None,
        "spa_pct": None,
    }
