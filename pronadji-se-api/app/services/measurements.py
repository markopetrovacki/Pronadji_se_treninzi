"""Računanje i provera telesnih merenja."""

from decimal import Decimal

from app.models import BodyMeasurement
from app.schemas.measurements import MeasurementOut, MeasurementValues

VALUE_FIELDS = tuple(MeasurementValues.model_fields)

# polje u kilogramima -> polje u procentima
PERCENT_FIELDS = {
    "body_fat_kg": "body_fat_pct",
    "muscle_mass_kg": "muscle_mass_pct",
    "body_water_kg": "body_water_pct",
    "protein_kg": "protein_pct",
    "bone_mineral_kg": "bone_mineral_pct",
}


def check_measurement(m: BodyMeasurement) -> str | None:
    """Vraća poruku o grešci, ili None ako je merenje ispravno."""
    if all(getattr(m, field) is None for field in VALUE_FIELDS):
        return "Unesi bar jednu vrednost."
    if m.weight_kg is not None:
        for field in PERCENT_FIELDS:
            part = getattr(m, field)
            if part is not None and part >= m.weight_kg:
                return "Masa masti, mišića, vode, proteina ili kostiju mora biti manja od telesne mase."
    return None


def to_measurement_out(m: BodyMeasurement, height_cm: Decimal | None) -> MeasurementOut:
    out = MeasurementOut.model_validate(m)
    if m.weight_kg is not None:
        if height_cm:
            height_m = height_cm / 100
            out.bmi = round(float(m.weight_kg / (height_m * height_m)), 1)
        for kg_field, pct_field in PERCENT_FIELDS.items():
            part = getattr(m, kg_field)
            if part is not None:
                setattr(out, pct_field, round(float(part / m.weight_kg * 100), 1))
    return out
