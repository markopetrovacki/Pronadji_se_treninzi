"""Oblik podataka za zahteve i saradnju."""

from datetime import datetime

from pydantic import BaseModel, ConfigDict, Field

from app.models import (
    ExperienceLevel,
    FigureType,
    GoalType,
    RequestStatus,
    SharingScope,
    TrainingPlace,
    WorkMode,
)
from app.schemas.measurements import MeasurementOut
from app.schemas.trainers import text_field


class RequestCreate(BaseModel):
    model_config = ConfigDict(extra="forbid")

    trainer_id: int
    message: text_field(500)
    goal: GoalType
    experience: ExperienceLevel
    days_per_week: int = Field(ge=1, le=7)
    mode: WorkMode
    available_times: text_field(200) | None = None
    injuries: text_field(1000) | None = None
    share: set[SharingScope] = Field(default_factory=set)


class RejectIn(BaseModel):
    reply: text_field(500)


class ClientRequestOut(BaseModel):
    """Zahtev kako ga vidi korisnik koji ga je poslao."""

    id: int
    trainer_id: int
    trainer_name: str
    message: str
    status: RequestStatus
    trainer_reply: str | None
    created_at: datetime
    responded_at: datetime | None


class TrainerRequestOut(BaseModel):
    """Zahtev kako ga vidi trener. Telesnih podataka ovde nema."""

    id: int
    first_name: str
    last_name: str
    avatar_url: str | None
    message: str
    goal: GoalType
    experience: ExperienceLevel
    days_per_week: int
    mode: WorkMode
    available_times: str | None
    injuries: str | None
    will_share: list[SharingScope]
    status: RequestStatus
    trainer_reply: str | None
    created_at: datetime
    seen_at: datetime | None


class CollaborationOut(BaseModel):
    """Aktivna saradnja kako je vidi korisnik."""

    id: int
    trainer_id: int
    trainer_name: str
    started_at: datetime
    shared: list[SharingScope]
    count_weight_loss: bool


class CollaborationUpdate(BaseModel):
    """`share` je cela nova lista onoga što trener sme da vidi."""

    model_config = ConfigDict(extra="forbid")

    share: set[SharingScope] = None
    count_weight_loss: bool = None


class ClientCard(BaseModel):
    collaboration_id: int
    first_name: str
    last_name: str
    avatar_url: str | None
    goal: GoalType | None
    started_at: datetime


class FormerClient(BaseModel):
    """Posle prekida ostaju samo ime, trajanje saradnje i trenerove beleške."""

    collaboration_id: int
    first_name: str
    last_name: str
    started_at: datetime
    ended_at: datetime
    note_count: int


class ClientPage(ClientCard):
    """Klijent kako ga vidi trener. Nepodeljena polja su prazna."""

    figure: FigureType | None
    experience: ExperienceLevel | None
    days_per_week: int | None
    place: TrainingPlace | None
    injuries: str | None
    shared: list[SharingScope]
    phone: str | None
    height_cm: float | None
    latest_measurement: MeasurementOut | None


class NoteIn(BaseModel):
    body: text_field(5000)


class NoteOut(BaseModel):
    model_config = ConfigDict(from_attributes=True)

    id: int
    body: str
    created_at: datetime
