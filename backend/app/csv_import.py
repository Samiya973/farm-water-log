import csv
import io
import math
from datetime import date

from sqlalchemy.orm import Session

from .models import Farm, MeterReading
from .validation import check_reading, flag_reason

REQUIRED_COLUMNS = {"reading_date", "volume_m3"}


class CsvError(ValueError):
    """The file as a whole cannot be processed (HTTP 400)."""


def import_readings(db: Session, farm: Farm, raw: bytes, today: date) -> dict:
    try:
        text = raw.decode("utf-8-sig")
    except UnicodeDecodeError:
        raise CsvError("File is not valid UTF-8 text. Please upload a CSV file.")
    if not text.strip():
        raise CsvError("The uploaded file is empty.")

    reader = csv.DictReader(io.StringIO(text))
    headers = {(h or "").strip() for h in (reader.fieldnames or [])}
    missing = REQUIRED_COLUMNS - headers
    if missing:
        raise CsvError(f"Missing required column(s): {', '.join(sorted(missing))}")

    # Load what is already stored once, then keep these in step as rows are saved,
    # so rows saved earlier in the same file count towards the median.
    existing = db.query(MeterReading.reading_date, MeterReading.volume_m3).filter(
        MeterReading.farm_id == farm.id
    )
    dates = set()
    volumes: list[float] = []
    for d, v in existing:
        dates.add(d)
        volumes.append(v)

    saved = flagged = 0
    rejected: list[dict] = []

    for row_number, raw_row in enumerate(reader, start=1):
        row = {(k or "").strip(): (v or "").strip() for k, v in raw_row.items() if k}
        raw_date = row.get("reading_date", "")
        raw_volume = row.get("volume_m3", "")

        if not raw_date and not raw_volume:
            continue  # blank line

        try:
            reading_date = date.fromisoformat(raw_date)
        except ValueError:
            rejected.append({"row": row_number, "reason": f"Invalid date '{raw_date}'"})
            continue

        try:
            volume = float(raw_volume)
            if math.isnan(volume) or math.isinf(volume):
                raise ValueError
        except ValueError:
            rejected.append({"row": row_number, "reason": f"Invalid volume '{raw_volume}'"})
            continue

        rejection = check_reading(reading_date, volume, dates, today)
        if rejection:
            rejected.append({"row": row_number, "reason": rejection.reason})
            continue

        reason = flag_reason(volume, volumes)
        db.add(
            MeterReading(
                farm_id=farm.id,
                reading_date=reading_date,
                volume_m3=volume,
                source="csv",
                is_flagged=reason is not None,
                flag_reason=reason,
            )
        )
        dates.add(reading_date)
        volumes.append(volume)
        saved += 1
        flagged += reason is not None

    db.commit()
    return {"saved": saved, "flagged": flagged, "rejected": rejected}