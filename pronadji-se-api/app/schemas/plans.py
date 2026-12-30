"""Oblik podataka za planove i treninge."""

from datetime import date, datetime, time
from typing import Annotated, Any, Literal

from pydantic import AfterValidator, BaseModel, ConfigDict, Field, model_validator

from app.models import (
    GoalType,
    PlanStatus,
    TrainingPlace,
    WorkoutFeeling,
    WorkoutStatus,
    WorkoutType,
)
from app.schemas.exercises import (
    DistanceM,
    ExerciseOut,
    Reps,
    Seconds,
    SetWeight,
    TemplateIn,
)
from app.schemas.trainers import text_field


def _reasonable_date(value: date) -> date:
    if not 2000 <= value.year <= 2100:
        raise ValueError("Datum nije ispravan.")
    return value


def _local_time(value: time) -> time:
    if value.tzinfo:
        raise ValueError("Vreme se šalje bez vremenske zone, npr. 18:00.")
    return value


PlanDate = Annotated[date, AfterValidator(_reasonable_date)]
LocalTime = Annotated[time, AfterValidator(_local_time)]


# ---------- PLAN ----------


class PlanCreate(BaseModel):
    model_config = ConfigDict(extra="forbid")

    name: text_field(120)
    goal: GoalType | None = None
    starts_on: PlanDate
    ends_on: PlanDate | None = None
    status: PlanStatus = PlanStatus.active


class PlanUpdate(BaseModel):
    """Šalju se samo polja koja se menjaju."""

    model_config = ConfigDict(extra="forbid")

    name: text_field(120) = None
    goal: GoalType | None = None
    starts_on: PlanDate = None
    ends_on: PlanDate | None = None
    status: PlanStatus = None


class RunningPlanCreate(BaseModel):
    """Plan „Od kauča do 5 km“. Dani: 1 = ponedeljak, 7 = nedelja."""

    model_config = ConfigDict(extra="forbid")

    starts_on: PlanDate
    weekdays: set[Annotated[int, Field(ge=1, le=7)]] = Field(min_length=3, max_length=3)


class PlanOut(BaseModel):
    model_config = ConfigDict(from_attributes=True)

    id: int
    name: str
    goal: GoalType | None
    starts_on: date
    ends_on: date | None
    status: PlanStatus
    created_at: datetime


class PlanChangeOut(BaseModel):
    id: int
    action: str
    details: dict[str, Any] | None
    workout_id: int | None
    changed_by: str | None
    by_owner: bool
    created_at: datetime


# ---------- TRENING ----------


class WorkoutContent(TemplateIn):
    """Sadržaj treninga ima isti oblik kao šablon, samo bez opšte beleške."""

    note: None = None


class WorkoutCreate(BaseModel):
    """Pošalji ili `template_id` ili `content`, ne oba."""

    model_config = ConfigDict(extra="forbid")

    plan_id: int | None = None
    scheduled_on: PlanDate
    scheduled_time: LocalTime | None = None
    template_id: int | None = None
    content: WorkoutContent | None = None

    @model_validator(mode="after")
    def exactly_one_source(self):
        if (self.template_id is None) == (self.content is None):
            raise ValueError("Pošalji ili template_id ili content.")
        return self


class WorkoutMove(BaseModel):
    model_config = ConfigDict(extra="forbid")

    scheduled_on: PlanDate
    scheduled_time: LocalTime | None = None


class SetDone(BaseModel):
    """Šta je stvarno urađeno u jednoj seriji."""

    model_config = ConfigDict(extra="forbid")

    reps: Reps | None = None
    weight_kg: SetWeight | None = None
    seconds: Seconds | None = None
    distance_m: DistanceM | None = None


class PreviousExercise(BaseModel):
    """Urađene serije iz prethodnog treninga sa istom vežbom."""

    exercise_id: int
    sets: list[SetDone]


class WorkoutFinish(BaseModel):
    model_config = ConfigDict(extra="forbid")

    as_planned: bool = Field(False, description="Neupisane serije upiši kao što su planirane")
    feeling: WorkoutFeeling | None = None
    user_note: text_field(2000) | None = None


class WorkoutSetOut(BaseModel):
    model_config = ConfigDict(from_attributes=True)

    id: int
    set_number: int
    planned_reps: int | None
    planned_weight_kg: float | None
    planned_seconds: int | None
    planned_distance_m: int | None
    done_reps: int | None
    done_weight_kg: float | None
    done_seconds: int | None
    done_distance_m: int | None
    done_at: datetime | None


class WorkoutExerciseOut(BaseModel):
    model_config = ConfigDict(from_attributes=True)

    id: int
    position: int
    rest_seconds: int | None
    note: str | None
    exercise: ExerciseOut
    sets: list[WorkoutSetOut]


class WorkoutCard(BaseModel):
    id: int
    plan_id: int | None
    name: str
    type: WorkoutType
    place: TrainingPlace | None
    scheduled_on: date
    scheduled_time: time | None
    duration_min: int | None
    # Prošao dan, a trening nije započet = missed
    status: WorkoutStatus
    sets_planned: int
    sets_done: int
    # Dodao ga je trener, a ne sam korisnik
    by_trainer: bool


class WorkoutOut(WorkoutCard):
    started_at: datetime | None
    finished_at: datetime | None
    feeling: WorkoutFeeling | None
    user_note: str | None
    exercises: list[WorkoutExerciseOut]


class WorkoutTotals(BaseModel):
    """Svi odrađeni treninzi do sada, za statistiku na profilu."""

    done: int
    # Dan prvog odrađenog treninga, prazno dok ga nema
    first_on: date | None


class WorkoutHistoryItem(BaseModel):
    id: int
    name: str
    type: WorkoutType
    place: TrainingPlace | None
    scheduled_on: date
    duration_min: int | None
    status: WorkoutStatus
    exercises: int
    exercises_done: int


class WorkoutHistory(BaseModel):
    # Koliko ih ukupno ima za izabrane filtere
    total: int
    items: list[WorkoutHistoryItem]


class StatsWeek(BaseModel):
    starts_on: date
    planned: int
    done: int
    missed: int
    minutes: int


class StatsDay(BaseModel):
    day: date
    status: Literal["done", "missed", "planned", "rest"]


class Streak(BaseModel):
    """Nedelje zaredom sa bar jednim treningom."""

    weeks: int
    since: date | None
    record: int


class MonthWeight(BaseModel):
    month: date
    # Prazno kada te vežbe nije bilo u tom mesecu
    weight_kg: float | None


class ExerciseWeights(BaseModel):
    exercise_id: int
    name: str
    months: list[MonthWeight]


class WorkoutStats(BaseModel):
    weeks: list[StatsWeek]
    days: list[StatsDay]
    streak: Streak
    weights: list[ExerciseWeights]


class DayOut(BaseModel):
    day: date
    workouts: list[WorkoutCard]


class WeekOut(BaseModel):
    """Sedam dana, od ponedeljka do nedelje."""

    starts_on: date
    ends_on: date
    workouts_planned: int
    workouts_done: int
    sets_planned: int
    sets_done: int
    completion_pct: int | None
    days: list[DayOut]
