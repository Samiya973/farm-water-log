from datetime import date
from enum import Enum
from typing import Annotated, Literal

from pydantic import BaseModel, ConfigDict, Field, StringConstraints

NonBlank = Annotated[str, StringConstraints(strip_whitespace=True, min_length=1)]


class IrrigationType(str, Enum):
    flood = "flood"
    drip = "drip"
    sprinkler = "sprinkler"


class FarmCreate(BaseModel):
    name: NonBlank
    owner_name: NonBlank
    area_hectares: float = Field(gt=0, allow_inf_nan=False)
    crop: NonBlank
    irrigation_type: IrrigationType
    automation_installed_on: date


class FarmUpdate(BaseModel):
    name: NonBlank | None = None
    owner_name: NonBlank | None = None
    area_hectares: float | None = Field(default=None, gt=0, allow_inf_nan=False)
    crop: NonBlank | None = None
    irrigation_type: IrrigationType | None = None
    automation_installed_on: date | None = None


class FarmOut(FarmCreate):
    model_config = ConfigDict(from_attributes=True)
    id: int


class ReadingCreate(BaseModel):
    # Negative and future values are checked in validation.py, not here,
    # so every rule lives in one place.
    reading_date: date
    volume_m3: float = Field(allow_inf_nan=False)


class ReadingOut(BaseModel):
    model_config = ConfigDict(from_attributes=True)
    id: int
    farm_id: int
    reading_date: date
    volume_m3: float
    source: Literal["manual", "csv"]
    is_flagged: bool
    flag_reason: str | None


class RejectedRow(BaseModel):
    row: int
    reason: str


class UploadResult(BaseModel):
    saved: int
    flagged: int
    rejected: list[RejectedRow]


class SummaryOut(BaseModel):
    status: Literal["ok", "insufficient_data"]
    baseline_daily: float | None
    post_daily: float | None
    reduction_percent: float | None
    water_saved_m3: float | None
    credits: int | None
    baseline_readings_count: int
    post_readings_count: int