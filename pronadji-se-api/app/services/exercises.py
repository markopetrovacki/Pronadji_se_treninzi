"""Pravila za vežbe i serije. Koriste ih i šabloni i treninzi."""

from collections.abc import Iterable

from fastapi import HTTPException, status
from sqlalchemy import exists, or_, select
from sqlalchemy.orm import Session

from app.models import Exercise, ExerciseMeasure, Goal, TemplateExercise, WorkoutExercise

# mera vežbe -> (obavezno polje, dozvoljena polja, poruka)
SET_RULES = {
    ExerciseMeasure.reps: ("reps", {"reps", "weight_kg"}, "broj ponavljanja"),
    ExerciseMeasure.seconds: ("seconds", {"seconds", "weight_kg"}, "trajanje u sekundama"),
    ExerciseMeasure.distance: ("distance_m", {"distance_m", "seconds"}, "razdaljinu u metrima"),
}


def visible_to(*user_ids: int):
    """Uslov za upit: vežbe sajta i vežbe koje su dodali navedeni korisnici."""
    return or_(Exercise.is_official, Exercise.created_by.in_(user_ids))


def load_exercises(db: Session, ids: Iterable[int], *user_ids: int) -> dict[int, Exercise]:
    """Učitava vežbe i proverava da korisnik sme da ih koristi."""
    wanted = set(ids)
    found = {
        e.id: e
        for e in db.scalars(select(Exercise).where(Exercise.id.in_(wanted), visible_to(*user_ids)))
    }
    if missing := wanted - found.keys():
        raise HTTPException(
            status.HTTP_404_NOT_FOUND, f"Vežba ne postoji (id: {min(missing)})."
        )
    return found


def check_set(exercise: Exercise, values: dict) -> None:
    """Na primer: plank mora imati sekunde, a čučanj broj ponavljanja."""
    required, allowed, label = SET_RULES[exercise.measure]
    filled = {name for name, value in values.items() if value is not None}
    if required not in filled:
        raise HTTPException(
            status.HTTP_422_UNPROCESSABLE_CONTENT, f"{exercise.name}: unesi {label}."
        )
    if filled - allowed:
        raise HTTPException(
            status.HTTP_422_UNPROCESSABLE_CONTENT,
            f"{exercise.name}: unet je podatak koji se za ovu vežbu ne meri.",
        )


def is_used(db: Session, exercise_id: int) -> bool:
    return db.scalar(
        select(
            or_(
                exists().where(TemplateExercise.exercise_id == exercise_id),
                exists().where(WorkoutExercise.exercise_id == exercise_id),
                exists().where(Goal.exercise_id == exercise_id),
            )
        )
    )
