"""Oblik podataka za ciljeve, termine, gotove planove, utiske i admin deo."""

import enum
from datetime import date, datetime
from decimal import Decimal

from pydantic import AwareDatetime, BaseModel, ConfigDict, Field, model_validator

from app.models import (
    AppointmentStatus,
    ExperienceLevel,
    GoalStatus,
    GoalType,
    ReviewStatus,
    TrainingPlace,
)
from app.schemas.plans import PlanDate
from app.schemas.trainers import text_field

# ---------- CILJEVI ----------


class GoalMetric(str, enum.Enum):
    weight_kg = "weight_kg"
    body_fat_pct = "body_fat_pct"
    waist_cm = "waist_cm"
    workouts_per_week = "workouts_per_week"
    workouts_per_month = "workouts_per_month"
    weeks_in_row = "weeks_in_row"
    exercise_weight = "exercise_weight"
    exercise_reps = "exercise_reps"
    exercise_seconds = "exercise_seconds"
    exercise_distance = "exercise_distance"


class GoalCreate(BaseModel):
    model_config = ConfigDict(extra="forbid")

    title: text_field(160)
    metric: GoalMetric
    exercise_id: int | None = Field(None, description="Obavezno za ciljeve exercise_*")
    start_value: Decimal | None = Field(
        None, ge=0, le=500_000, decimal_places=2, description="Prazno = trenutna vrednost"
    )
    target_value: Decimal = Field(gt=0, le=500_000, decimal_places=2)
    due_on: PlanDate | None = None


class GoalUpdate(BaseModel):
    model_config = ConfigDict(extra="forbid")

    title: text_field(160) = None
    due_on: PlanDate | None = None
    status: GoalStatus = None


class GoalOut(BaseModel):
    id: int
    title: str
    metric: str
    exercise_id: int | None
    exercise_name: str | None
    start_value: float | None
    current_value: float | None
    target_value: float
    progress_pct: int | None
    # Cilj je dostignut; korisnik ga zatim sam označava kao ostvaren
    reached: bool
    # Prikazuje se uz cilj kada je ispod zdravog raspona
    warning: str | None
    due_on: date | None
    status: GoalStatus
    achieved_at: datetime | None
    created_at: datetime


# ---------- TERMINI ----------


class AppointmentIn(BaseModel):
    """Vreme se šalje sa vremenskom zonom, npr. 2027-01-15T18:00:00+01:00."""

    model_config = ConfigDict(extra="forbid")

    starts_at: AwareDatetime
    ends_at: AwareDatetime
    location: text_field(160) | None = None
    focus: text_field(200) | None = None
    # Trening uz termin: ili nov iz šablona (template_id), ili trening koji je već u kalendaru
    template_id: int | None = None
    workout_id: int | None = None

    @model_validator(mode="after")
    def check_duration(self):
        minutes = (self.ends_at - self.starts_at).total_seconds() / 60
        if not 10 <= minutes <= 8 * 60:
            raise ValueError("Termin može da traje od 10 minuta do 8 sati.")
        if self.template_id is not None and self.workout_id is not None:
            raise ValueError("Pošalji ili template_id ili workout_id.")
        return self


class AppointmentOut(BaseModel):
    id: int
    collaboration_id: int
    other_name: str
    starts_at: datetime
    ends_at: datetime
    location: str | None
    focus: str | None
    workout_id: int | None
    workout_name: str | None
    status: AppointmentStatus


# ---------- GOTOVI PLANOVI ----------


class SuggestedPlanCard(BaseModel):
    model_config = ConfigDict(from_attributes=True)

    id: int
    name: str
    goal: GoalType
    experience: ExperienceLevel
    days_per_week: int
    place: TrainingPlace
    is_published: bool


class SuggestedDayOut(BaseModel):
    weekday: int
    template_id: int
    template_name: str


class SuggestedPlanOut(SuggestedPlanCard):
    days: list[SuggestedDayOut]


class SuggestedPlanUse(BaseModel):
    model_config = ConfigDict(extra="forbid")

    starts_on: PlanDate
    weeks: int = Field(4, ge=1, le=12)


# ---------- UTISCI ----------


class ReviewIn(BaseModel):
    model_config = ConfigDict(extra="forbid")

    rating: int = Field(ge=1, le=5)
    body: text_field(2000) | None = None


class OwnReviewOut(BaseModel):
    model_config = ConfigDict(from_attributes=True)

    rating: int
    body: str | None
    status: ReviewStatus
    created_at: datetime


class PublicReviewOut(BaseModel):
    author: str
    rating: int
    body: str | None
    created_at: datetime


class PastCollaborationOut(BaseModel):
    id: int
    trainer_id: int
    trainer_name: str
    started_at: datetime
    ended_at: datetime | None
    review: OwnReviewOut | None


# ---------- ADMIN ----------


class Decision(BaseModel):
    approve: bool


class Publish(BaseModel):
    is_published: bool


class AdminReviewOut(BaseModel):
    id: int
    trainer_name: str
    client_name: str
    rating: int
    body: str | None
    status: ReviewStatus
    created_at: datetime


class AdminSummary(BaseModel):
    """Koliko čega čeka administratora, za oznake u meniju."""

    reviews: int
    certificates: int
    parks: int
    # Razgovori u kojima ima nepročitanih poruka
    questions: int
    feedback: int


class AdminCertificateOut(BaseModel):
    id: int
    trainer_name: str
    # Za kontakt, ako dokument treba da se pokaže
    trainer_email: str
    # Prazno dok profil trenera nije javan
    trainer_id: int | None
    title: str
    issuer: str | None
    year: int | None
    status: ReviewStatus
