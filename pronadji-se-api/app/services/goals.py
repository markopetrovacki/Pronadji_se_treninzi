"""Pravila za ciljeve i računanje napretka."""

from calendar import monthrange
from datetime import date, timedelta
from decimal import Decimal

from fastapi import HTTPException, status
from sqlalchemy import delete, func, select
from sqlalchemy.orm import Session

from app.models import (
    BodyMeasurement,
    ConsentType,
    Exercise,
    ExerciseMeasure,
    Goal,
    GoalStatus,
    SharingScope,
    User,
    Workout,
    WorkoutExercise,
    WorkoutSet,
    WorkoutStatus,
)
from app.schemas.extras import GoalCreate, GoalMetric, GoalOut, GoalUpdate
from app.services import notifications
from app.services.consents import active_consent
from app.services.exercises import load_exercises
from app.services.plans import today
from app.services.workout_stats import get_streak

MAX_ACTIVE_GOALS = 20

# Ispod ovoga se cilj prihvata, ali uz upozorenje
HEALTHY_BMI = Decimal("18.5")
LOW_BODY_FAT_PCT = 10
# Teška pothranjenost prema Svetskoj zdravstvenoj organizaciji. Ispod ovoga se cilj odbija.
DANGEROUS_BMI = Decimal("16")

LOW_GOAL_WARNING = (
    "Cilj koji si postavio/la je ispod zdravog raspona i može da naškodi tvom zdravlju. "
    "Vodi računa o sebi i posavetuj se sa lekarom pre nego što nastaviš."
)

# Ciljevi sa telesnim podacima i dozvola koja je treneru potrebna da ih vidi
BODY_METRICS = {
    GoalMetric.weight_kg: SharingScope.weight_height,
    GoalMetric.body_fat_pct: SharingScope.body_composition,
    GoalMetric.waist_cm: SharingScope.measurements,
}

# Ciljevi vezani za vežbu: šta se gleda i koje mere vežba sme da ima
EXERCISE_METRICS = {
    GoalMetric.exercise_weight: (
        WorkoutSet.done_weight_kg,
        {ExerciseMeasure.reps, ExerciseMeasure.seconds},
    ),
    GoalMetric.exercise_reps: (WorkoutSet.done_reps, {ExerciseMeasure.reps}),
    GoalMetric.exercise_seconds: (WorkoutSet.done_seconds, {ExerciseMeasure.seconds}),
    GoalMetric.exercise_distance: (WorkoutSet.done_distance_m, {ExerciseMeasure.distance}),
}


# Broje se od nule; vrednost je najveći cilj koji ima smisla
COUNT_METRICS = {
    GoalMetric.workouts_per_week: (14, "Najviše 14 treninga sedmično."),
    GoalMetric.workouts_per_month: (60, "Najviše 60 treninga mesečno."),
    GoalMetric.weeks_in_row: (260, "Najviše 260 nedelja zaredom."),
}


def _current_period(metric: GoalMetric) -> tuple[date, date]:
    """Tekuća nedelja ili tekući mesec."""
    now = today()
    if metric == GoalMetric.workouts_per_week:
        monday = now - timedelta(days=now.weekday())
        return monday, monday + timedelta(days=6)
    return now.replace(day=1), now.replace(day=monthrange(now.year, now.month)[1])


def invalid(message: str) -> HTTPException:
    return HTTPException(status.HTTP_422_UNPROCESSABLE_CONTENT, message)


def current_value(
    db: Session, user_id: int, metric: GoalMetric, exercise_id: int | None
) -> Decimal | None:
    if metric in EXERCISE_METRICS:
        # Najbolji rezultat do sada
        column, _ = EXERCISE_METRICS[metric]
        best = db.scalar(
            select(func.max(column))
            .join(WorkoutExercise, WorkoutExercise.id == WorkoutSet.workout_exercise_id)
            .join(Workout, Workout.id == WorkoutExercise.workout_id)
            .where(Workout.user_id == user_id, WorkoutExercise.exercise_id == exercise_id)
        )
        return Decimal(best) if best is not None else None

    if metric == GoalMetric.weeks_in_row:
        return Decimal(get_streak(db, user_id).weeks)

    if metric in COUNT_METRICS:
        first, last = _current_period(metric)
        return Decimal(
            db.scalar(
                select(func.count())
                .select_from(Workout)
                .where(
                    Workout.user_id == user_id,
                    Workout.scheduled_on.between(first, last),
                    Workout.status.in_([WorkoutStatus.done, WorkoutStatus.partial]),
                )
            )
        )

    column = {
        GoalMetric.weight_kg: BodyMeasurement.weight_kg,
        GoalMetric.waist_cm: BodyMeasurement.waist_cm,
        GoalMetric.body_fat_pct: func.round(
            BodyMeasurement.body_fat_kg / BodyMeasurement.weight_kg * 100, 1
        ),
    }[metric]
    return db.scalar(
        select(column)
        .where(BodyMeasurement.user_id == user_id, column.is_not(None))
        .order_by(BodyMeasurement.measured_on.desc(), BodyMeasurement.id.desc())
        .limit(1)
    )


def health_warning(user: User, metric: str, start: Decimal | None, target: Decimal) -> str | None:
    """Tekst upozorenja kada je cilj ispod zdravog raspona, inače None. Cilj se ne odbija."""
    if metric == GoalMetric.body_fat_pct.value and target < LOW_BODY_FAT_PCT:
        return LOW_GOAL_WARNING
    height = user.profile.height_cm
    losing = start is None or target < start
    if metric == GoalMetric.weight_kg.value and losing and height:
        if target < HEALTHY_BMI * (height / 100) ** 2:
            return LOW_GOAL_WARNING
    return None


def _check_target(user: User, data: GoalCreate, start: Decimal) -> None:
    """Odbija samo greške u kucanju i vrednosti opasne po život."""
    if data.metric == GoalMetric.body_fat_pct and not 5 <= data.target_value <= 60:
        raise invalid("Cilj za procenat masti mora biti između 5 i 60.")
    if data.metric != GoalMetric.weight_kg:
        return
    if not 30 <= data.target_value <= 300:
        raise invalid("Ciljna masa nije ispravna.")
    if data.target_value > start:
        return
    height = user.profile.height_cm
    if height is None:
        raise HTTPException(status.HTTP_409_CONFLICT, "Prvo upiši visinu u profil.")
    if data.target_value < DANGEROUS_BMI * (height / 100) ** 2:
        raise invalid(
            "Ova masa bi bila opasna po zdravlje, pa ne možemo da je postavimo kao cilj. "
            "Ako te brine tvoja težina, razgovaraj sa lekarom ili nekim kome veruješ."
        )


def create_goal(db: Session, user: User, data: GoalCreate) -> Goal:
    if data.metric in EXERCISE_METRICS:
        if data.exercise_id is None:
            raise invalid("Izaberi vežbu za ovaj cilj.")
        exercise = load_exercises(db, [data.exercise_id], user.id)[data.exercise_id]
        if exercise.measure not in EXERCISE_METRICS[data.metric][1]:
            raise invalid("Ova vrsta cilja ne odgovara izabranoj vežbi.")
    elif data.exercise_id is not None:
        raise invalid("Ovaj cilj nije vezan za vežbu.")
    if data.metric in COUNT_METRICS:
        highest, message = COUNT_METRICS[data.metric]
        if data.target_value > highest:
            raise invalid(message)
        if data.target_value % 1:
            raise invalid("Upiši ceo broj.")
    if data.metric in BODY_METRICS and not active_consent(db, user.id, ConsentType.body_data):
        raise HTTPException(
            status.HTTP_403_FORBIDDEN, "Prvo prihvati saglasnost za telesne podatke."
        )
    active = db.scalar(
        select(func.count())
        .select_from(Goal)
        .where(Goal.user_id == user.id, Goal.status == GoalStatus.active)
    )
    if active >= MAX_ACTIVE_GOALS:
        raise HTTPException(
            status.HTTP_409_CONFLICT, f"Možeš imati najviše {MAX_ACTIVE_GOALS} aktivnih ciljeva."
        )

    start = data.start_value
    if data.metric in COUNT_METRICS:
        start = Decimal(0)
    elif start is None:
        start = current_value(db, user.id, data.metric, data.exercise_id)
        if start is None and data.metric in EXERCISE_METRICS:
            start = Decimal(0)
    if start is None:
        raise invalid("Upiši početnu vrednost ili prvo dodaj merenje.")
    if start == data.target_value:
        raise invalid("Cilj mora da se razlikuje od početne vrednosti.")
    if data.metric not in BODY_METRICS and data.target_value < start:
        raise invalid("Cilj mora biti veći od trenutnog rezultata.")
    _check_target(user, data, start)

    goal = Goal(
        user_id=user.id,
        title=data.title,
        exercise_id=data.exercise_id,
        metric=data.metric.value,
        start_value=start,
        target_value=data.target_value,
        due_on=data.due_on,
    )
    db.add(goal)
    if warning := health_warning(user, goal.metric, start, goal.target_value):
        notifications.goal_warning(db, user.id, warning)
    db.commit()
    return goal


def update_goal(db: Session, goal: Goal, data: GoalUpdate) -> Goal:
    changes = data.model_dump(exclude_unset=True)
    if "status" in changes and changes["status"] != goal.status:
        goal.achieved_at = func.now() if changes["status"] == GoalStatus.achieved else None
    for name, value in changes.items():
        setattr(goal, name, value)
    db.commit()
    return goal


def delete_body_goals(db: Session, user_id: int) -> None:
    db.execute(
        delete(Goal).where(
            Goal.user_id == user_id, Goal.metric.in_([metric.value for metric in BODY_METRICS])
        )
    )


def to_goal_out(db: Session, goal: Goal) -> GoalOut:
    metric = GoalMetric(goal.metric)
    current = current_value(db, goal.user_id, metric, goal.exercise_id)
    start, target = goal.start_value, goal.target_value
    progress, reached = None, False
    if current is not None and start is not None and start != target:
        progress = max(0, min(100, int((current - start) / (target - start) * 100)))
        reached = progress == 100
    exercise = db.get(Exercise, goal.exercise_id) if goal.exercise_id else None
    return GoalOut(
        id=goal.id,
        title=goal.title,
        metric=goal.metric,
        exercise_id=goal.exercise_id,
        exercise_name=exercise.name if exercise else None,
        start_value=start,
        current_value=current,
        target_value=target,
        progress_pct=progress,
        reached=reached,
        warning=health_warning(
            db.get_one(User, goal.user_id), goal.metric, start, target
        ),
        due_on=goal.due_on,
        status=goal.status,
        achieved_at=goal.achieved_at,
        created_at=goal.created_at,
    )


def list_goals(db: Session, user_id: int, scopes: set[SharingScope] | None = None) -> list[GoalOut]:
    """`scopes` se šalje kada gleda trener: telesne ciljeve vidi samo uz dozvolu."""
    goals = db.scalars(
        select(Goal).where(Goal.user_id == user_id).order_by(Goal.status, Goal.id.desc())
    ).all()
    if scopes is not None:
        hidden = {metric.value for metric, scope in BODY_METRICS.items() if scope not in scopes}
        goals = [goal for goal in goals if goal.metric not in hidden]
    return [to_goal_out(db, goal) for goal in goals]
