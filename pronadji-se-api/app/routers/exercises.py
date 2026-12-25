"""Vežbe: vežbe sajta i one koje je korisnik sam dodao."""

from typing import Annotated

from fastapi import APIRouter, HTTPException, Query, status
from sqlalchemy import select
from sqlalchemy.exc import IntegrityError

from app.dependencies import CurrentUser, DbSession
from app.models import Exercise, ExperienceLevel, User
from app.schemas.exercises import ExerciseCreate, ExerciseOut, ExerciseUpdate
from app.services.exercises import is_used, visible_to

router = APIRouter(prefix="/exercises", tags=["Vežbe"])


def get_own_exercise(db: DbSession, user: User, exercise_id: int) -> Exercise:
    exercise = db.get(Exercise, exercise_id)
    if exercise is None or exercise.is_official or exercise.created_by != user.id:
        raise HTTPException(status.HTTP_404_NOT_FOUND, "Vežba ne postoji među tvojim vežbama.")
    return exercise


@router.get("")
def list_exercises(
    user: CurrentUser,
    db: DbSession,
    search: Annotated[str | None, Query(max_length=80)] = None,
    muscle_group: str | None = None,
    level: ExperienceLevel | None = None,
    only_mine: bool = False,
    limit: Annotated[int, Query(ge=1, le=100)] = 50,
    offset: Annotated[int, Query(ge=0)] = 0,
) -> list[ExerciseOut]:
    query = select(Exercise).where(visible_to(user.id))
    if only_mine:
        query = query.where(Exercise.created_by == user.id)
    if search:
        query = query.where(Exercise.name.icontains(search.strip(), autoescape=True))
    if muscle_group:
        query = query.where(Exercise.muscle_group == muscle_group)
    if level:
        query = query.where(Exercise.level == level)
    return db.scalars(query.order_by(Exercise.name, Exercise.id).limit(limit).offset(offset)).all()


@router.post("", status_code=status.HTTP_201_CREATED)
def create_exercise(data: ExerciseCreate, user: CurrentUser, db: DbSession) -> ExerciseOut:
    exercise = Exercise(created_by=user.id, **data.model_dump())
    db.add(exercise)
    db.commit()
    return exercise


@router.patch("/{exercise_id}")
def update_exercise(
    exercise_id: int, data: ExerciseUpdate, user: CurrentUser, db: DbSession
) -> ExerciseOut:
    exercise = get_own_exercise(db, user, exercise_id)
    changes = data.model_dump(exclude_unset=True)
    new_measure = changes.get("measure", exercise.measure)
    if new_measure != exercise.measure and is_used(db, exercise.id):
        raise HTTPException(
            status.HTTP_409_CONFLICT, "Vežba se već koristi, pa način merenja ne može da se menja."
        )
    for name, value in changes.items():
        setattr(exercise, name, value)
    db.commit()
    return exercise


@router.delete("/{exercise_id}", status_code=status.HTTP_204_NO_CONTENT)
def delete_exercise(exercise_id: int, user: CurrentUser, db: DbSession) -> None:
    exercise = get_own_exercise(db, user, exercise_id)
    in_use = HTTPException(
        status.HTTP_409_CONFLICT, "Vežba se koristi u šablonu, treningu ili cilju."
    )
    if is_used(db, exercise.id):
        raise in_use
    db.delete(exercise)
    try:
        db.commit()
    except IntegrityError:
        db.rollback()
        raise in_use
