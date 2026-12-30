"""Istorija treninga, statistika i kontinuitet na stranici Moj plan treninga."""

from collections import defaultdict
from datetime import date, timedelta

from sqlalchemy import and_, func, or_, select
from sqlalchemy.orm import Session

from app.models import (
    Exercise,
    ExerciseMeasure,
    Workout,
    WorkoutExercise,
    WorkoutSet,
    WorkoutStatus,
    WorkoutType,
)
from app.schemas.plans import (
    ExerciseWeights,
    MonthWeight,
    StatsDay,
    StatsWeek,
    Streak,
    WorkoutHistory,
    WorkoutHistoryItem,
    WorkoutStats,
)
from app.services.plans import today

DONE = (WorkoutStatus.done, WorkoutStatus.partial)
HEAT_WEEKS = 12
WEIGHT_MONTHS = 6
WEIGHT_EXERCISES = 5


def monday_of(day: date) -> date:
    return day - timedelta(days=day.weekday())


# ---------- KONTINUITET ----------


def get_streak(db: Session, user_id: int) -> Streak:
    """Nedelje zaredom sa bar jednim treningom. Tekuća još traje, pa ne prekida niz."""
    days = db.scalars(
        select(Workout.scheduled_on)
        .where(Workout.user_id == user_id, Workout.status.in_(DONE))
        .distinct()
    )
    record = length = 0
    first = previous = None
    for monday in sorted({monday_of(day) for day in days}):
        if previous != monday - timedelta(days=7):
            length, first = 0, monday
        length += 1
        record = max(record, length)
        previous = monday
    if previous is None or previous < monday_of(today()) - timedelta(days=7):
        length, first = 0, None
    return Streak(weeks=length, since=first, record=record)


# ---------- ISTORIJA ----------


def get_history(
    db: Session,
    user_id: int,
    first: date | None,
    last: date | None,
    type: WorkoutType | None,
    status: WorkoutStatus | None,
    limit: int,
) -> WorkoutHistory:
    """Prošli treninzi, najnoviji prvo. Današnji ulazi tek kada je započet."""
    missed = and_(Workout.status == WorkoutStatus.planned, Workout.scheduled_on < today())
    where = [
        Workout.user_id == user_id,
        Workout.status != WorkoutStatus.proposed,
        or_(Workout.status != WorkoutStatus.planned, missed),
    ]
    if first:
        where.append(Workout.scheduled_on >= first)
    if last:
        where.append(Workout.scheduled_on <= last)
    if type:
        where.append(Workout.type == type)
    if status:
        # U bazi propušten trening ostaje „planned“, samo mu je dan prošao
        where.append(missed if status == WorkoutStatus.missed else Workout.status == status)

    total = db.scalar(select(func.count()).select_from(Workout).where(*where))
    # Vežba je urađena kada je upisana bar jedna njena serija
    done_exercises = (
        select(func.count(func.distinct(WorkoutSet.workout_exercise_id)))
        .join(WorkoutExercise, WorkoutExercise.id == WorkoutSet.workout_exercise_id)
        .where(WorkoutExercise.workout_id == Workout.id, WorkoutSet.done_at.is_not(None))
        .correlate(Workout)
        .scalar_subquery()
    )
    exercises = (
        select(func.count())
        .select_from(WorkoutExercise)
        .where(WorkoutExercise.workout_id == Workout.id)
        .correlate(Workout)
        .scalar_subquery()
    )
    rows = db.execute(
        select(Workout, exercises, done_exercises)
        .where(*where)
        .order_by(
            Workout.scheduled_on.desc(), Workout.scheduled_time.desc().nulls_last(), Workout.id.desc()
        )
        .limit(limit)
    )
    return WorkoutHistory(
        total=total,
        items=[
            WorkoutHistoryItem(
                id=workout.id,
                name=workout.name,
                type=workout.type,
                place=workout.place,
                scheduled_on=workout.scheduled_on,
                duration_min=workout.duration_min,
                status=WorkoutStatus.missed
                if workout.status == WorkoutStatus.planned
                else workout.status,
                exercises=count,
                exercises_done=done,
            )
            for workout, count, done in rows
        ],
    )


# ---------- STATISTIKA ----------


def get_stats(db: Session, user_id: int, weeks: int) -> WorkoutStats:
    """Zbir po nedeljama, poslednjih 12 nedelja dan po dan i najveće težine po mesecima."""
    now = today()
    this_monday = monday_of(now)
    first = this_monday - timedelta(weeks=weeks - 1)
    heat_first = this_monday - timedelta(weeks=HEAT_WEEKS - 1)
    rows = db.execute(
        select(Workout.scheduled_on, Workout.status, Workout.duration_min).where(
            Workout.user_id == user_id,
            Workout.status != WorkoutStatus.proposed,
            Workout.scheduled_on.between(
                min(first, heat_first), this_monday + timedelta(days=6)
            ),
        )
    ).all()

    by_week = {
        first + timedelta(weeks=i): {"planned": 0, "done": 0, "missed": 0, "minutes": 0}
        for i in range(weeks)
    }
    by_day: dict[date, set[str]] = defaultdict(set)
    for day, status, minutes in rows:
        done = status in DONE
        missed = status == WorkoutStatus.planned and day < now
        by_day[day].add("done" if done else "missed" if missed else "planned")
        week = by_week.get(monday_of(day))
        if week is None:
            continue
        week["planned"] += 1
        week["done"] += done
        week["missed"] += missed
        week["minutes"] += (minutes or 0) if done else 0

    def day_status(day: date) -> str:
        # Ako je tog dana bar jedan trening urađen, dan se računa kao trening
        found = by_day.get(day, set())
        return next((name for name in ("done", "missed", "planned") if name in found), "rest")

    return WorkoutStats(
        weeks=[StatsWeek(starts_on=monday, **values) for monday, values in by_week.items()],
        days=[
            StatsDay(day=day, status=day_status(day))
            for day in (heat_first + timedelta(days=i) for i in range(HEAT_WEEKS * 7))
        ],
        streak=get_streak(db, user_id),
        weights=_weights(db, user_id, now),
    )


def _weights(db: Session, user_id: int, now: date) -> list[ExerciseWeights]:
    """Najveća radna težina po mesecu, za vežbe koje korisnik najčešće radi sa težinom."""
    months = []
    year, month = now.year, now.month
    for _ in range(WEIGHT_MONTHS):
        months.insert(0, date(year, month, 1))
        year, month = (year, month - 1) if month > 1 else (year - 1, 12)

    start = func.date_trunc("month", Workout.scheduled_on)
    rows = db.execute(
        select(
            Exercise.id,
            Exercise.name,
            start.label("month"),
            func.max(WorkoutSet.done_weight_kg),
            func.count(func.distinct(Workout.id)),
        )
        .join(WorkoutExercise, WorkoutExercise.exercise_id == Exercise.id)
        .join(Workout, Workout.id == WorkoutExercise.workout_id)
        .join(WorkoutSet, WorkoutSet.workout_exercise_id == WorkoutExercise.id)
        .where(
            Workout.user_id == user_id,
            Workout.scheduled_on >= months[0],
            Exercise.measure == ExerciseMeasure.reps,
            WorkoutSet.done_weight_kg > 0,
        )
        .group_by(Exercise.id, Exercise.name, start)
    ).all()

    found: dict[int, dict] = {}
    for exercise_id, name, month_start, weight, times in rows:
        item = found.setdefault(exercise_id, {"name": name, "times": 0, "best": {}})
        item["times"] += times
        item["best"][month_start.date()] = weight
    common = sorted(found.items(), key=lambda pair: (-pair[1]["times"], pair[1]["name"]))
    return [
        ExerciseWeights(
            exercise_id=exercise_id,
            name=item["name"],
            months=[MonthWeight(month=m, weight_kg=item["best"].get(m)) for m in months],
        )
        for exercise_id, item in common[:WEIGHT_EXERCISES]
    ]
