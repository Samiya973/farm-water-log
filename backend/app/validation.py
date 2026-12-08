"""Every reading rule lives here. The API and the CSV importer both call these."""
import statistics
from dataclasses import dataclass
from datetime import date
from typing import Iterable, Literal

MIN_READINGS_FOR_FLAG = 5
FLAG_MULTIPLIER = 3


@dataclass(frozen=True)
class Rejection:
    kind: Literal["invalid", "duplicate"]
    reason: str


def check_reading(
    reading_date: date,
    volume_m3: float,
    existing_dates: Iterable[date],
    today: date,
) -> Rejection | None:
    """Return a Rejection if the reading must NOT be stored, otherwise None."""
    if volume_m3 < 0:
        return Rejection("invalid", "Volume cannot be negative")
    if reading_date > today:
        return Rejection("invalid", "Reading date is in the future")
    if reading_date in existing_dates:
        return Rejection("duplicate", f"Duplicate date {reading_date.isoformat()}")
    return None


def flag_reason(volume_m3: float, stored_volumes: list[float]) -> str | None:
    """Return a readable reason if the reading should be stored but flagged."""
    if len(stored_volumes) < MIN_READINGS_FOR_FLAG:
        return None
    median = statistics.median(stored_volumes)
    if volume_m3 > FLAG_MULTIPLIER * median:
        return (
            f"Over {FLAG_MULTIPLIER}× farm median "
            f"({volume_m3:.1f} m³ vs median {median:.1f} m³)"
        )
    return None