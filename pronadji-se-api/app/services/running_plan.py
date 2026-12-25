"""Plan trčanja „Od kauča do 5 km“: 8 nedelja, tri treninga nedeljno.

Pauza između serija je hodanje, pa odbrojavanje u treningu govori kada opet treba trčati.
"""

from datetime import timedelta

from sqlalchemy import select
from sqlalchemy.orm import Session

from app.models import (
    Exercise,
    ExerciseMeasure,
    ExperienceLevel,
    GoalType,
    Plan,
    PlanStatus,
    TrainingPlace,
    Workout,
    WorkoutExercise,
    WorkoutSet,
    WorkoutStatus,
    WorkoutType,
)
from app.schemas.plans import RunningPlanCreate
from app.services.plans import PlanAccess, check_plan, lock_owner, log_change

NAME = "Od kauča do 5 km"
# minuta trčanja, minuta hodanja posle toga, koliko puta
INTERVALS = [(1, 2, 8), (2, 2, 6), (3, 2, 5), (5, 2, 4), (8, 2, 3), (10, 2, 2), (20, 0, 1)]
WARM_UP = "Pre i posle trčanja hodaj brzo oko 5 minuta. Trči tempom u kom možeš da pričaš."


def _exercise(db: Session, name: str, measure: ExerciseMeasure) -> Exercise:
    """Zvanična vežba sajta. Ako je baza upisana pre nego što je ova vežba dodata, pravi je."""
    exercise = db.scalar(select(Exercise).where(Exercise.name == name, Exercise.is_official))
    if exercise is None:
        exercise = Exercise(
            name=name,
            muscle_group="Kondicija",
            measure=measure,
            level=ExperienceLevel.beginner,
            is_official=True,
        )
        db.add(exercise)
    return exercise


def create_running_plan(db: Session, access: PlanAccess, data: RunningPlanCreate) -> Plan:
    lock_owner(db, access)
    by_time = _exercise(db, "Trčanje na vreme", ExerciseMeasure.seconds)
    by_distance = _exercise(db, "Trčanje", ExerciseMeasure.distance)
    weeks = len(INTERVALS) + 1
    plan = Plan(
        user_id=access.owner.id,
        created_by=access.actor.id,
        name=NAME,
        goal=GoalType.endurance,
        starts_on=data.starts_on,
        ends_on=data.starts_on + timedelta(days=weeks * 7 - 1),
        status=PlanStatus.active,
    )
    check_plan(db, plan)
    db.add(plan)
    db.flush()

    for offset in range(weeks * 7):
        day = data.starts_on + timedelta(days=offset)
        if day.isoweekday() not in data.weekdays:
            continue
        week = offset // 7
        if week < len(INTERVALS):
            run, walk, times = INTERVALS[week]
            item = WorkoutExercise(
                exercise=by_time,
                position=1,
                rest_seconds=walk * 60 or None,
                note=f"Između trčanja hodaj {walk} min. {WARM_UP}" if walk else WARM_UP,
                sets=[
                    WorkoutSet(set_number=n, planned_seconds=run * 60) for n in range(1, times + 1)
                ],
            )
            minutes = (run + walk) * times
        else:
            item = WorkoutExercise(
                exercise=by_distance,
                position=1,
                note=WARM_UP,
                sets=[WorkoutSet(set_number=1, planned_distance_m=5000)],
            )
            minutes = 40
        db.add(
            Workout(
                user_id=access.owner.id,
                plan_id=plan.id,
                name=f"Trčanje, {week + 1}. nedelja",
                type=WorkoutType.running,
                place=TrainingPlace.outdoor,
                scheduled_on=day,
                duration_min=minutes + 10,
                status=WorkoutStatus.planned,
                exercises=[item],
            )
        )
    log_change(db, access, plan.id, "plan_napravljen", {"name": plan.name})
    db.commit()
    return plan
