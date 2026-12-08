import math
from datetime import date
from typing import Iterable, Protocol


class ReadingLike(Protocol):
    reading_date: date
    volume_m3: float
    is_flagged: bool


M3_PER_CREDIT = 1000


def compute_summary(automation_date: date, readings: Iterable[ReadingLike]) -> dict:
    """Pure function: baseline, post-automation usage, water saved and credits."""
    usable = [r for r in readings if not r.is_flagged]
    baseline = [r.volume_m3 for r in usable if r.reading_date < automation_date]
    post = [r.volume_m3 for r in usable if r.reading_date >= automation_date]

    result = {
        "status": "insufficient_data",
        "baseline_daily": None,
        "post_daily": None,
        "reduction_percent": None,
        "water_saved_m3": None,
        "credits": None,
        "baseline_readings_count": len(baseline),
        "post_readings_count": len(post),
    }
    if not baseline or not post:
        return result

    baseline_daily = sum(baseline) / len(baseline)
    post_daily = sum(post) / len(post)
    saved = max(0.0, sum(baseline_daily - v for v in post))
    reduction = (
        (baseline_daily - post_daily) / baseline_daily * 100 if baseline_daily else None
    )

    result.update(
        status="ok",
        baseline_daily=round(baseline_daily, 2),
        post_daily=round(post_daily, 2),
        reduction_percent=None if reduction is None else round(reduction, 2),
        water_saved_m3=round(saved, 2),
        credits=math.floor(saved / M3_PER_CREDIT),
    )
    return result