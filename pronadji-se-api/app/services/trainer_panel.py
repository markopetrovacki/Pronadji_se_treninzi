"""Pregled klijenata u trenerskom panelu: poslednji i sledeći trening, napredak i ko traži pažnju."""

from datetime import timedelta

from sqlalchemy import func, select
from sqlalchemy.orm import Session

from app.models import (
    Appointment,
    AppointmentStatus,
    Collaboration,
    CollaborationRequest,
    Goal,
    GoalStatus,
    RequestStatus,
    TrainerProfile,
    User,
    Workout,
    WorkoutStatus,
)
from app.schemas.collaborations import Attention, ClientListItem, PanelSummary
from app.schemas.extras import GoalMetric
from app.services.goals import BODY_METRICS, to_goal_out
from app.services.plans import TIMEZONE, today
from app.services.sharing import visible_scopes

# Posle ovoliko dana bez treninga klijent prelazi u „treba pažnju“
INACTIVE_DAYS = 7
OPEN = (AppointmentStatus.pending, AppointmentStatus.confirmed)


def get_summary(db: Session, trainer: TrainerProfile) -> PanelSummary:
    first_of_month = func.date_trunc("month", func.now())
    clients, new_clients = db.execute(
        select(
            func.count(), func.count().filter(Collaboration.started_at >= first_of_month)
        ).where(Collaboration.trainer_id == trainer.id, Collaboration.ended_at.is_(None))
    ).one()
    requests = dict(
        db.execute(
            select(CollaborationRequest.status, func.count())
            .where(CollaborationRequest.trainer_id == trainer.id)
            .group_by(CollaborationRequest.status)
        ).all()
    )
    return PanelSummary(
        clients=clients,
        new_clients=new_clients,
        pending=requests.get(RequestStatus.pending, 0),
        accepted=requests.get(RequestStatus.accepted, 0),
        rejected=requests.get(RequestStatus.rejected, 0),
    )


def _workouts(db: Session, client_ids: list[int]) -> dict:
    """Po klijentu: poslednji urađen, sledeći zakazan, i broj urađenih i zakazanih u 30 dana."""
    done = Workout.status.in_([WorkoutStatus.done, WorkoutStatus.partial])
    planned = Workout.status.in_([WorkoutStatus.planned, WorkoutStatus.proposed])
    recent = Workout.scheduled_on > today() - timedelta(days=30)
    rows = db.execute(
        select(
            Workout.user_id,
            func.max(Workout.scheduled_on).filter(done),
            func.min(Workout.scheduled_on).filter(planned, Workout.scheduled_on >= today()),
            func.count().filter(done, recent),
            func.count().filter(
                Workout.status != WorkoutStatus.proposed, recent, Workout.scheduled_on <= today()
            ),
        )
        .where(Workout.user_id.in_(client_ids))
        .group_by(Workout.user_id)
    )
    return {user_id: tuple(values) for user_id, *values in rows}


def _appointments(db: Session, collaboration_ids: list[int]) -> dict:
    """Po saradnji: poslednji održan i sledeći zakazan termin."""
    rows = db.execute(
        select(
            Appointment.collaboration_id,
            func.max(Appointment.starts_at).filter(Appointment.status == AppointmentStatus.done),
            func.min(Appointment.starts_at).filter(
                Appointment.status.in_(OPEN), Appointment.starts_at > func.now()
            ),
        )
        .where(Appointment.collaboration_id.in_(collaboration_ids))
        .group_by(Appointment.collaboration_id)
    )
    return {collaboration_id: (last, following) for collaboration_id, last, following in rows}


def _progress(db: Session, collaboration: Collaboration, goals: list[Goal]) -> int | None:
    """Napredak ka cilju za masu, a bez njega ka najnovijem cilju koji trener sme da vidi."""
    if not goals:
        return None
    scopes = visible_scopes(db, collaboration)
    hidden = {metric.value for metric, scope in BODY_METRICS.items() if scope not in scopes}
    visible = [goal for goal in goals if goal.metric not in hidden]
    if not visible:
        return None
    visible.sort(key=lambda goal: (goal.metric != GoalMetric.weight_kg.value, -goal.id))
    return to_goal_out(db, visible[0]).progress_pct


def list_clients(db: Session, trainer: TrainerProfile) -> list[ClientListItem]:
    rows = db.execute(
        select(User, Collaboration, CollaborationRequest.goal)
        .join(Collaboration, Collaboration.client_id == User.id)
        .join(CollaborationRequest, CollaborationRequest.id == Collaboration.request_id)
        .where(Collaboration.trainer_id == trainer.id, Collaboration.ended_at.is_(None))
        .order_by(User.first_name, User.last_name, User.id)
    ).all()
    client_ids = [client.id for client, _, _ in rows]
    workouts = _workouts(db, client_ids)
    appointments = _appointments(db, [collaboration.id for _, collaboration, _ in rows])
    goals: dict[int, list[Goal]] = {}
    for goal in db.scalars(
        select(Goal).where(Goal.user_id.in_(client_ids), Goal.status == GoalStatus.active)
    ):
        goals.setdefault(goal.user_id, []).append(goal)

    result = []
    for client, collaboration, requested_goal in rows:
        last_workout, next_workout, done, planned = workouts.get(client.id, (None, None, 0, 0))
        last_appointment, next_appointment = appointments.get(collaboration.id, (None, None))
        trained = [last_workout] if last_workout else []
        if last_appointment:
            trained.append(last_appointment.astimezone(TIMEZONE).date())
        last_training = max(trained, default=None)

        attention = []
        since = last_training or collaboration.started_at.astimezone(TIMEZONE).date()
        if (today() - since).days >= INACTIVE_DAYS:
            attention.append(Attention.inactive)
        if next_workout is None and next_appointment is None:
            attention.append(Attention.nothing_planned)

        result.append(
            ClientListItem(
                collaboration_id=collaboration.id,
                first_name=client.first_name,
                last_name=client.last_name,
                avatar_url=client.profile.avatar_url,
                goal=client.profile.goal or requested_goal,
                started_at=collaboration.started_at,
                last_training_on=last_training,
                next_workout_on=next_workout,
                next_appointment_at=next_appointment,
                workouts_30_days=done,
                planned_30_days=planned,
                progress_pct=_progress(db, collaboration, goals.get(client.id, [])),
                attention=attention,
            )
        )
    return result
