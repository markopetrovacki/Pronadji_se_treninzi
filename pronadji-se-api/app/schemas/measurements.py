"""Oblik podataka za telesna merenja."""

from datetime import date
from decimal import Decimal
from typing import Annotated

from pydantic import AfterValidator, BaseModel, ConfigDict, Field

from app.models import MeasurementSource


def _valid_date(value: date) -> date:
    if not date(1950, 1, 1) <= value <= date.today():
        raise ValueError("Datum merenja ne može biti u budućnosti.")
    return value


MeasuredOn = Annotated[date, AfterValidator(_valid_date)]
WeightKg = Annotated[Decimal, Field(ge=20, le=400, decimal_places=2)]
PartKg = Annotated[Decimal, Field(ge=0, le=400, decimal_places=2)]
BoneKg = Annotated[Decimal, Field(ge=0, le=20, decimal_places=2)]
Cm = Annotated[Decimal, Field(ge=10, le=300, decimal_places=1)]


class MeasurementValues(BaseModel):
    model_config = ConfigDict(extra="forbid")

    weight_kg: WeightKg | None = None
    body_fat_kg: PartKg | None = None
    muscle_mass_kg: PartKg | None = None
    body_water_kg: PartKg | None = None
    protein_kg: PartKg | None = None
    bone_mineral_kg: BoneKg | None = None
    visceral_fat_level: int | None = Field(None, ge=0, le=60)
    body_score: int | None = Field(None, ge=0, le=100)
    shoulders_cm: Cm | None = None
    chest_cm: Cm | None = None
    waist_cm: Cm | None = None
    hips_cm: Cm | None = None
    left_arm_cm: Cm | None = None
    right_arm_cm: Cm | None = None
    left_thigh_cm: Cm | None = None
    right_thigh_cm: Cm | None = None
    calf_cm: Cm | None = None


class MeasurementCreate(MeasurementValues):
    measured_on: MeasuredOn
    source: MeasurementSource = MeasurementSource.manual


class MeasurementUpdate(MeasurementValues):
    """Šalju se samo polja koja se menjaju. `null` briše vrednost."""

    measured_on: MeasuredOn = None
    source: MeasurementSource = None


class MeasurementOut(BaseModel):
    model_config = ConfigDict(from_attributes=True)

    id: int
    measured_on: date
    source: MeasurementSource
    weight_kg: float | None
    body_fat_kg: float | None
    muscle_mass_kg: float | None
    body_water_kg: float | None
    protein_kg: float | None
    bone_mineral_kg: float | None
    visceral_fat_level: int | None
    body_score: int | None
    shoulders_cm: float | None
    chest_cm: float | None
    waist_cm: float | None
    hips_cm: float | None
    left_arm_cm: float | None
    right_arm_cm: float | None
    left_thigh_cm: float | None
    right_thigh_cm: float | None
    calf_cm: float | None

    # Računa se pri svakom čitanju, ne čuva se u bazi
    bmi: float | None = None
    body_fat_pct: float | None = None
    muscle_mass_pct: float | None = None
    body_water_pct: float | None = None
    protein_pct: float | None = None
    bone_mineral_pct: float | None = None


class ClientMeasurementOut(MeasurementOut):
    """Ono što vidi trener."""

    by_trainer: bool


class OwnMeasurementOut(MeasurementOut):
    """Ono što korisnik vidi u svojoj istoriji: i ko je upisao merenje."""

    by_trainer: bool
    # Prazno ako je trener u međuvremenu obrisao nalog
    entered_by_name: str | None
    edited_on: date | None
