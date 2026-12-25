"""Oblik podataka za vežbe i šablone treninga."""

from datetime import datetime
from decimal import Decimal
from typing import Annotated

from pydantic import BaseModel, ConfigDict, Field

from app.models import ExerciseMeasure, ExperienceLevel, TrainingPlace, WorkoutType
from app.schemas.trainers import text_field

Reps = Annotated[int, Field(ge=1, le=1000)]
SetWeight = Annotated[Decimal, Field(ge=0, le=1000, decimal_places=2)]
Seconds = Annotated[int, Field(ge=1, le=86_400)]
DistanceM = Annotated[int, Field(ge=1, le=500_000)]


class ExerciseCreate(BaseModel):
    model_config = ConfigDict(extra="forbid")

    name: text_field(120)
    description: text_field(3000) | None = None
    muscle_group: text_field(80) | None = None
    measure: ExerciseMeasure = ExerciseMeasure.reps
    level: ExperienceLevel | None = None


class ExerciseUpdate(ExerciseCreate):
    """Šalju se samo polja koja se menjaju."""

    name: text_field(120) = None
    measure: ExerciseMeasure = None


class ExerciseOut(BaseModel):
    model_config = ConfigDict(from_attributes=True)

    id: int
    name: str
    description: str | None
    muscle_group: str | None
    measure: ExerciseMeasure
    level: ExperienceLevel | None
    image_url: str | None
    is_official: bool


class TemplateSetIn(BaseModel):
    model_config = ConfigDict(extra="forbid")

    reps: Reps | None = None
    weight_kg: SetWeight | None = None
    seconds: Seconds | None = None
    distance_m: DistanceM | None = None


class TemplateExerciseIn(BaseModel):
    model_config = ConfigDict(extra="forbid")

    exercise_id: int
    rest_seconds: int | None = Field(None, ge=0, le=3600)
    note: text_field(300) | None = None
    sets: list[TemplateSetIn] = Field(min_length=1, max_length=20)


class TemplateIn(BaseModel):
    """Redosled vežbi i serija je redosled u poslatoj listi."""

    model_config = ConfigDict(extra="forbid")

    name: text_field(120)
    type: WorkoutType
    place: TrainingPlace | None = None
    duration_min: int | None = Field(None, ge=1, le=600)
    note: text_field(2000) | None = None
    exercises: list[TemplateExerciseIn] = Field(min_length=1, max_length=30)


class TemplateSetOut(BaseModel):
    model_config = ConfigDict(from_attributes=True)

    set_number: int
    reps: int | None
    weight_kg: float | None
    seconds: int | None
    distance_m: int | None


class TemplateExerciseOut(BaseModel):
    model_config = ConfigDict(from_attributes=True)

    id: int
    position: int
    rest_seconds: int | None
    note: str | None
    exercise: ExerciseOut
    sets: list[TemplateSetOut]


class TemplateCard(BaseModel):
    id: int
    name: str
    type: WorkoutType
    place: TrainingPlace | None
    duration_min: int | None
    is_official: bool
    exercise_count: int
    created_at: datetime


class TemplateOut(BaseModel):
    id: int
    name: str
    type: WorkoutType
    place: TrainingPlace | None
    duration_min: int | None
    note: str | None
    is_official: bool
    created_at: datetime
    exercises: list[TemplateExerciseOut]
