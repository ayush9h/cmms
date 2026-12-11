from datetime import date, timedelta

from app.auth import free_limit, over_limit


def user(tier="free", ends=None):
    return {"tier": tier, "trial_ends": ends}


def test_free_trial():
    today = date.today()
    assert free_limit(user(), "assets") == 20  # tokens without the claim stay open
    assert free_limit(user(ends=today.isoformat()), "assets") == 20  # last day still counts
    assert free_limit(user(ends=(today - timedelta(days=1)).isoformat()), "assets") == 0
    assert free_limit(user("premium", "2000-01-01"), "assets") is None
    assert "free month has ended" in over_limit("assets", 0).detail
