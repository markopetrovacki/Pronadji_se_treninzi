"""Oblik podataka za stranicu Moj profil."""

from datetime import date, datetime
from decimal import Decimal
from typing import Annotated

from pydantic import AfterValidator, BaseModel, ConfigDict, Field, StringConstraints

from app.models import ConsentType, ExperienceLevel, FigureType, GoalType, TrainingPlace
from app.schemas.auth import Name


def _valid_birth_date(value: date) -> date:
    if not date(1900, 1, 1) <= value <= date.today():
        raise ValueError("Datum rođenja nije ispravan.")
    return value


Username = Annotated[
    str,
    StringConstraints(strip_whitespace=True, pattern=r"^[A-Za-z0-9._]{3,40}$"),
    AfterValidator(str.lower),
]
Phone = Annotated[
    str, StringConstraints(strip_whitespace=True, pattern=r"^\+?[0-9 /()-]{6,29}$")
]


class ProfileUpdate(BaseModel):
    """Šalju se samo polja koja se menjaju. `null` briše vrednost (osim imena i prezimena)."""

    model_config = ConfigDict(extra="forbid")

    first_name: Name = None
    last_name: Name = None
    username: Username | None = None
    birth_date: Annotated[date, AfterValidator(_valid_birth_date)] | None = None
    city_id: int | None = None
    phone: Phone | None = None
    figure: FigureType | None = None
    height_cm: Decimal | None = Field(None, ge=100, le=250, decimal_places=1)
    goal: GoalType | None = None
    experience: ExperienceLevel | None = None
    days_per_week: int | None = Field(None, ge=1, le=7)
    place: TrainingPlace | None = None


class ProfileOut(BaseModel):
    first_name: str
    last_name: str
    email: str
    username: str | None
    avatar_url: str | None
    birth_date: date | None
    city_id: int | None
    phone: str | None
    figure: FigureType | None
    height_cm: float | None
    goal: GoalType | None
    experience: ExperienceLevel | None
    days_per_week: int | None
    place: TrainingPlace | None
    member_since: datetime


class CityOut(BaseModel):
    model_config = ConfigDict(from_attributes=True)

    id: int
    name: str


class ConsentOut(BaseModel):
    model_config = ConfigDict(from_attributes=True)

    type: ConsentType
    document_version: str
    granted_at: datetime
