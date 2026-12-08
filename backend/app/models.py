from datetime import date, datetime, timezone

from sqlalchemy import (
    Boolean,
    CheckConstraint,
    Date,
    DateTime,
    Float,
    ForeignKey,
    String,
    Text,
    UniqueConstraint,
)
from sqlalchemy.orm import Mapped, mapped_column, relationship

from .database import Base


class Farm(Base):
    __tablename__ = "farms"
    __table_args__ = (
        CheckConstraint("area_hectares > 0", name="ck_farms_area_positive"),
        CheckConstraint(
            "irrigation_type IN ('flood', 'drip', 'sprinkler')",
            name="ck_farms_irrigation_type",
        ),
    )

    id: Mapped[int] = mapped_column(primary_key=True)
    name: Mapped[str] = mapped_column(String(120))
    owner_name: Mapped[str] = mapped_column(String(120))
    area_hectares: Mapped[float] = mapped_column(Float)
    crop: Mapped[str] = mapped_column(String(60), index=True)
    irrigation_type: Mapped[str] = mapped_column(String(20))
    automation_installed_on: Mapped[date] = mapped_column(Date)
    created_at: Mapped[datetime] = mapped_column(
        DateTime, default=lambda: datetime.now(timezone.utc)
    )

    readings: Mapped[list["MeterReading"]] = relationship(
        back_populates="farm", cascade="all, delete-orphan"
    )


class MeterReading(Base):
    __tablename__ = "meter_readings"
    __table_args__ = (
        UniqueConstraint("farm_id", "reading_date", name="uq_reading_farm_date"),
        CheckConstraint("volume_m3 >= 0", name="ck_reading_volume_non_negative"),
        CheckConstraint("source IN ('manual', 'csv')", name="ck_reading_source"),
    )

    id: Mapped[int] = mapped_column(primary_key=True)
    farm_id: Mapped[int] = mapped_column(ForeignKey("farms.id"), index=True)
    reading_date: Mapped[date] = mapped_column(Date)
    volume_m3: Mapped[float] = mapped_column(Float)
    source: Mapped[str] = mapped_column(String(10))
    is_flagged: Mapped[bool] = mapped_column(Boolean, default=False)
    flag_reason: Mapped[str | None] = mapped_column(Text, nullable=True)

    farm: Mapped[Farm] = relationship(back_populates="readings")