from fastapi import APIRouter, Depends, HTTPException
from sqlalchemy import func
from sqlalchemy.orm import Session

from ..database import get_db
from ..models import Farm
from ..schemas import FarmCreate, FarmOut, FarmUpdate

router = APIRouter(prefix="/farms", tags=["farms"])


def get_farm_or_404(db: Session, farm_id: int) -> Farm:
    farm = db.get(Farm, farm_id)
    if farm is None:
        raise HTTPException(status_code=404, detail=f"Farm {farm_id} not found")
    return farm


@router.post("", response_model=FarmOut, status_code=201)
def create_farm(payload: FarmCreate, db: Session = Depends(get_db)):
    farm = Farm(**payload.model_dump())
    db.add(farm)
    db.commit()
    db.refresh(farm)
    return farm


@router.get("", response_model=list[FarmOut])
def list_farms(crop: str | None = None, db: Session = Depends(get_db)):
    query = db.query(Farm)
    if crop and crop.strip():
        query = query.filter(func.lower(Farm.crop) == crop.strip().lower())
    return query.order_by(Farm.id).all()


@router.get("/{farm_id}", response_model=FarmOut)
def get_farm(farm_id: int, db: Session = Depends(get_db)):
    return get_farm_or_404(db, farm_id)


@router.patch("/{farm_id}", response_model=FarmOut)
def update_farm(farm_id: int, payload: FarmUpdate, db: Session = Depends(get_db)):
    farm = get_farm_or_404(db, farm_id)
    for field, value in payload.model_dump(exclude_none=True).items():
        setattr(farm, field, value)
    db.commit()
    db.refresh(farm)
    return farm