from datetime import date

from app.validation import check_reading, flag_reason

TODAY = date(2026, 12, 8)


def test_valid_reading_passes():
    assert check_reading(date(2026, 8, 1), 100.0, set(), TODAY) is None


def test_zero_volume_is_allowed():
    assert check_reading(date(2026, 8, 1), 0.0, set(), TODAY) is None


def test_negative_volume_rejected():
    r = check_reading(date(2026, 8, 1), -1.0, set(), TODAY)
    assert r.kind == "invalid" and "negative" in r.reason


def test_future_date_rejected():
    r = check_reading(date(2026, 12, 9), 10.0, set(), TODAY)
    assert r.kind == "invalid" and "future" in r.reason


def test_today_is_not_future():
    assert check_reading(TODAY, 10.0, set(), TODAY) is None


def test_duplicate_rejected_with_date_in_reason():
    r = check_reading(date(2026, 8, 3), 10.0, {date(2026, 8, 3)}, TODAY)
    assert r.kind == "duplicate"
    assert r.reason == "Duplicate date 2026-08-03"


def test_no_flag_with_fewer_than_five_readings():
    assert flag_reason(10_000, [100, 100, 100, 100]) is None


def test_flag_with_five_readings():
    reason = flag_reason(312.0, [98.5] * 5)
    assert reason == "Over 3× farm median (312.0 m³ vs median 98.5 m³)"


def test_exactly_three_times_median_is_not_flagged():
    assert flag_reason(300.0, [100.0] * 5) is None


def test_just_over_three_times_median_is_flagged():
    assert flag_reason(300.1, [100.0] * 5) is not None