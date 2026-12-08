from dataclasses import dataclass
from datetime import date, timedelta

from app.summary import compute_summary

AUTOMATION = date(2026, 9, 1)


@dataclass
class R:
    reading_date: date
    volume_m3: float
    is_flagged: bool = False


def make(volumes, start, flagged=()):
    return [
        R(start + timedelta(days=i), v, i in flagged) for i, v in enumerate(volumes)
    ]


def test_brief_worked_example():
    readings = make([100, 110, 90], date(2026, 8, 29)) + make([70, 80], AUTOMATION)
    s = compute_summary(AUTOMATION, readings)
    assert s["status"] == "ok"
    assert s["baseline_daily"] == 100
    assert s["post_daily"] == 75
    assert s["reduction_percent"] == 25
    assert s["water_saved_m3"] == 50
    assert s["credits"] == 0
    assert (s["baseline_readings_count"], s["post_readings_count"]) == (3, 2)


def test_flagged_readings_are_ignored():
    readings = make([100, 100, 5000], date(2026, 8, 29), flagged={2}) + make([50], AUTOMATION)
    s = compute_summary(AUTOMATION, readings)
    assert s["baseline_daily"] == 100
    assert s["baseline_readings_count"] == 2


def test_no_baseline_is_insufficient():
    s = compute_summary(AUTOMATION, make([50, 60], AUTOMATION))
    assert s["status"] == "insufficient_data"
    assert s["baseline_daily"] is None and s["credits"] is None
    assert s["post_readings_count"] == 2


def test_no_post_is_insufficient():
    s = compute_summary(AUTOMATION, make([100, 100], date(2026, 8, 30)))
    assert s["status"] == "insufficient_data"
    assert s["baseline_readings_count"] == 2


def test_no_readings_at_all():
    assert compute_summary(AUTOMATION, [])["status"] == "insufficient_data"


def test_reading_on_automation_date_counts_as_post():
    readings = [R(date(2026, 8, 31), 100), R(AUTOMATION, 60)]
    s = compute_summary(AUTOMATION, readings)
    assert s["baseline_readings_count"] == 1
    assert s["post_readings_count"] == 1
    assert s["post_daily"] == 60


def test_negative_savings_clamped_to_zero():
    readings = [R(date(2026, 8, 31), 100), R(AUTOMATION, 150)]
    s = compute_summary(AUTOMATION, readings)
    assert s["water_saved_m3"] == 0
    assert s["credits"] == 0
    assert s["reduction_percent"] == -50


def test_credits_are_floored():
    # 30 post days, each 100 m3 below baseline = 3000 m3 saved -> 3 credits
    readings = [R(date(2026, 8, 31), 200)] + make([100] * 30, AUTOMATION)
    assert compute_summary(AUTOMATION, readings)["credits"] == 3
    # 29 days -> 2900 m3 saved -> 2 credits
    readings = [R(date(2026, 8, 31), 200)] + make([100] * 29, AUTOMATION)
    assert compute_summary(AUTOMATION, readings)["credits"] == 2


def test_zero_baseline_gives_null_reduction():
    readings = [R(date(2026, 8, 31), 0), R(AUTOMATION, 0)]
    s = compute_summary(AUTOMATION, readings)
    assert s["status"] == "ok"
    assert s["reduction_percent"] is None