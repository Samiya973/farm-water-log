from datetime import date

from fastapi import APIRouter, Depends, File, HTTPException, Query, UploadFile
from sqlalchemy.orm import Session

from ..csv_import import CsvError, import_readings
from ..database import get_db
from ..models import MeterReading
from ..schemas import ReadingCreate, ReadingOut, SummaryOut, UploadResult
from ..summary import compute_summary
from ..validation import check_reading, flag_reason
from .farms import get_farm_or_404

router = APIRouter(prefix="/farms/{farm_id}", tags=["readings"])


@router.post("/readings", response_model=ReadingOut, status_code=201)
def add_reading(farm_id: int, payload: ReadingCreate, db: Session = Depends(get_db)):
    farm = get_farm_or_404(db, farm_id)
    stored = db.query(MeterReading.reading_date, MeterReading.volume_m3).filter(
        MeterReading.farm_id == farm.id
    ).all()

    rejection = check_reading(
        payload.reading_date,
        payload.volume_m3,
        {d for d, _ in stored},
        date.today(),
    )
    if rejection:
        status = 409 if rejection.kind == "duplicate" else 422
        raise HTTPException(status_code=status, detail=rejection.reason)

    reason = flag_reason(payload.volume_m3, [v for _, v in stored])
    reading = MeterReading(
        farm_id=farm.id,
        reading_date=payload.reading_date,
        volume_m3=payload.volume_m3,
        source="manual",
        is_flagged=reason is not None,
        flag_reason=reason,
    )
    db.add(reading)
    db.commit()
    db.refresh(reading)
    return reading


@router.get("/readings", response_model=list[ReadingOut])
def list_readings(
    farm_id: int,
    date_from: date | None = Query(None, alias="from"),
    date_to: date | None = Query(None, alias="to"),
    db: Session = Depends(get_db),
):
    get_farm_or_404(db, farm_id)
    query = db.query(MeterReading).filter(MeterReading.farm_id == farm_id)
    if date_from:
        query = query.filter(MeterReading.reading_date >= date_from)
    if date_to:
        query = query.filter(MeterReading.reading_date <= date_to)
    return query.order_by(MeterReading.reading_date).all()


@router.post("/readings/upload", response_model=UploadResult)
async def upload_readings(
    farm_id: int, file: UploadFile = File(...), db: Session = Depends(get_db)
):
    farm = get_farm_or_404(db, farm_id)
    raw = await file.read()
    try:
        return import_readings(db, farm, raw, date.today())
    except CsvError as exc:
        raise HTTPException(status_code=400, detail=str(exc))


@router.get("/summary", response_model=SummaryOut)
def get_summary(farm_id: int, db: Session = Depends(get_db)):
    farm = get_farm_or_404(db, farm_id)
    readings = db.query(MeterReading).filter(MeterReading.farm_id == farm.id).all()
    return compute_summary(farm.automation_installed_on, readings)