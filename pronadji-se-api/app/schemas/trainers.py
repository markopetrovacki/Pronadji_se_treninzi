"""Oblik podataka za trenere."""

from datetime import date, time
from typing import Annotated

from pydantic import (
    AfterValidator,
    BaseModel,
    ConfigDict,
    Field,
    StringConstraints,
    model_validator,
)

from app.models import ReviewStatus, TrainerAvailability
from app.schemas.auth import Email


def _valid_year(value: int) -> int:
    if not 1950 <= value <= date.today().year:
        raise ValueError("Godina nije ispravna.")
    return value


def text_field(max_length: int):
    return Annotated[
        str, StringConstraints(strip_whitespace=True, min_length=1, max_length=max_length)
    ]


Year = Annotated[int, AfterValidator(_valid_year)]
Instagram = Annotated[
    str,
    StringConstraints(strip_whitespace=True, pattern=r"^@?[A-Za-z0-9._]{1,30}$"),
    AfterValidator(lambda value: value.lstrip("@")),
]
Youtube = Annotated[
    str,
    StringConstraints(
        strip_whitespace=True,
        max_length=200,
        pattern=r"^https://(www\.)?(youtube\.com|youtu\.be)/[^\s]+$",
    ),
]


class SpecialtyOut(BaseModel):
    model_config = ConfigDict(from_attributes=True)

    id: int
    name: str


class TrainerUpdate(BaseModel):
    """Šalju se samo polja koja se menjaju. `null` briše vrednost gde je dozvoljeno."""

    model_config = ConfigDict(extra="forbid")

    headline: text_field(160) | None = None
    bio: text_field(5000) | None = None
    city_id: int | None = None
    workplace: text_field(160) | None = None
    training_since: Year | None = None
    works_in_person: bool = None
    works_online: bool = None
    availability: TrainerAvailability = None
    max_clients: int | None = Field(None, ge=1, le=500)
    contact_email: Email | None = None
    instagram: Instagram | None = None
    youtube: Youtube | None = None
    is_published: bool = None
    specialty_ids: set[int] = Field(None, max_length=10)


class WorkingHours(BaseModel):
    model_config = ConfigDict(from_attributes=True)

    weekday: int = Field(ge=1, le=7, description="1 = ponedeljak, 7 = nedelja")
    starts_at: time
    ends_at: time

    @model_validator(mode="after")
    def check_order(self):
        if self.starts_at.tzinfo or self.ends_at.tzinfo:
            raise ValueError("Vreme se šalje bez vremenske zone, npr. 08:00.")
        if self.ends_at <= self.starts_at:
            raise ValueError("Kraj mora biti posle početka.")
        return self


class CertificateIn(BaseModel):
    title: text_field(160)
    issuer: text_field(160) | None = None
    year: Year | None = None


class CertificateOut(BaseModel):
    model_config = ConfigDict(from_attributes=True)

    id: int
    title: str
    issuer: str | None
    year: int | None


class OwnCertificateOut(CertificateOut):
    status: ReviewStatus


class TrainerCard(BaseModel):
    """Kartica na stranici Treneri."""

    id: int
    first_name: str
    last_name: str
    avatar_url: str | None
    headline: str | None
    city: str | None
    workplace: str | None
    training_since: int | None
    works_in_person: bool
    works_online: bool
    availability: TrainerAvailability
    specialties: list[SpecialtyOut]
    has_verified_certificate: bool
    rating: float | None
    review_count: int


class TrainerList(BaseModel):
    """Jedna strana liste i ukupan broj trenera za izabrane filtere."""

    total: int
    items: list[TrainerCard]


class TrainersSummary(BaseModel):
    """Brojke na vrhu i na dnu stranice Treneri."""

    trainers: int
    cities: int
    total_kg_lost: float | None


class TrainerPage(TrainerCard):
    """Javna stranica jednog trenera."""

    bio: str | None
    contact_email: str | None
    instagram: str | None
    youtube: str | None
    working_hours: list[WorkingHours]
    certificates: list[CertificateOut]
    # Koliko je klijenata do sada radilo sa trenerom
    client_count: int
    # Prazno ako trener nije zadao najveći broj klijenata
    free_places: int | None
    # Prazno dok bar tri klijenta ne dozvole da se njihov rezultat računa
    total_kg_lost: float | None


class OwnTrainerOut(TrainerPage):
    """Ono što trener vidi o svom profilu."""

    city_id: int | None
    max_clients: int | None
    is_published: bool
    certificates: list[OwnCertificateOut]
