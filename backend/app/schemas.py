from datetime import date
from enum import Enum
from typing import Annotated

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