"""Trening uz termin sa trenerom.

Trening se odmah upisuje klijentu kao predlog, pa ga oboje vide u kalendaru. Kad klijent potvrdi
termin, trening postaje deo njegovog plana, a kad se termin otkaže, trening nestaje.
"""

from sqlalchemy.orm import Session

from app.models import Appointment, AppointmentStatus, User, Workout, WorkoutStatus
from app.services.plans import (
    TIMEZONE,
    UNSTARTED,
    PlanAccess,
    active_plan_id,
    from_template,
)


def _when(appointment: Appointment, client_id: int, db: Session) -> dict:
    """Dan, vreme i plan treninga prate termin."""
    start = appointment.starts_at.astimezone(TIMEZONE)
    return {
        "scheduled_on": start.date(),
        "scheduled_time": start.time().replace(second=0, microsecond=0),
        "plan_id": active_plan_id(db, client_id, start.date()),
    }


def attach_training(
    db: Session, appointment: Appointment, client: User, trainer: User, template_id: int
) -> None:
    """Kopira trenerov šablon klijentu, u vreme termina."""
    access = PlanAccess(owner=client, actor=trainer)
    appointment.workout = Workout(
        user_id=client.id,
        created_by=trainer.id,
        status=WorkoutStatus.proposed,
        **_when(appointment, client.id, db),
        **from_template(db, access, template_id),
    )


def detach_training(db: Session, appointment: Appointment) -> None:
    """Briše trening koji je nastao uz termin. Započet trening i klijentov sopstveni ostaju."""
    workout = appointment.workout
    appointment.workout = None
    if (
        workout is not None
        and workout.status in UNSTARTED
        and workout.created_by not in (None, workout.user_id)
    ):
        db.flush()
        db.delete(workout)


def sync_training(db: Session, appointment: Appointment) -> None:
    """Posle izmene termina: trening ide na isti dan i sat, i čeka odobrenje kad i termin."""
    workout = appointment.workout
    if workout is None or workout.status not in UNSTARTED:
        return
    for name, value in _when(appointment, workout.user_id, db).items():
        setattr(workout, name, value)
    if workout.created_by not in (None, workout.user_id):
        waiting = appointment.status == AppointmentStatus.pending
        workout.status = WorkoutStatus.proposed if waiting else WorkoutStatus.planned
