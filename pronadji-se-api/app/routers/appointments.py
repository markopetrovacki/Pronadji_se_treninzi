"""Termini: trener zakazuje, klijent potvrđuje, a oboje mogu da otkažu.

Uz termin trener može da pošalje i trening (vidi app/services/appointments.py).
"""

from datetime import datetime, timedelta, timezone
from typing import Annotated

from fastapi import APIRouter, Depends, HTTPException, Query, status
from pydantic import AwareDatetime
from sqlalchemy import or_, select
from sqlalchemy.orm import selectinload

from app.dependencies import CurrentTrainer, CurrentUser, DbSession
from app.models import (
    Appointment,
    AppointmentStatus,
    Collaboration,
    TrainerProfile,
    User,
    Workout,
)
from app.routers.trainer_clients import ActiveClient
from app.schemas.extras import AppointmentIn, AppointmentOut
from app.services import notifications
from app.services.appointments import attach_training, detach_training, sync_training
from app.services.notifications import full_name, trainer_user

router = APIRouter(tags=["Termini"])

OPEN = (AppointmentStatus.pending, AppointmentStatus.confirmed)


def period(
    date_from: AwareDatetime | None = None, date_to: AwareDatetime | None = None
) -> tuple[datetime, datetime]:
    """Bez datuma vraća narednih 30 dana. Najduži period je 100 dana."""
    start = date_from or datetime.now(timezone.utc)
    end = date_to or start + timedelta(days=30)
    if not timedelta(0) < end - start <= timedelta(days=100):
        raise HTTPException(status.HTTP_422_UNPROCESSABLE_CONTENT, "Period nije ispravan.")
    return start, end


Period = Annotated[tuple[datetime, datetime], Depends(period)]


def to_out(appointment: Appointment, other_name: str) -> AppointmentOut:
    names = set(AppointmentOut.model_fields) - {"other_name", "workout_name"}
    return AppointmentOut(
        **{name: getattr(appointment, name) for name in names},
        other_name=other_name,
        workout_name=appointment.workout.name if appointment.workout else None,
    )


def lock_for_trainer(db: DbSession, trainer: TrainerProfile, appointment_id: int) -> Appointment:
    """Samo dok saradnja traje."""
    appointment = db.scalar(
        select(Appointment)
        .join(Collaboration, Collaboration.id == Appointment.collaboration_id)
        .where(
            Appointment.id == appointment_id,
            Collaboration.trainer_id == trainer.id,
            Collaboration.ended_at.is_(None),
        )
        .with_for_update(of=Appointment)
    )
    if appointment is None:
        raise HTTPException(status.HTTP_404_NOT_FOUND, "Termin ne postoji.")
    return appointment


def lock_for_client(db: DbSession, user: User, appointment_id: int) -> Appointment:
    appointment = db.scalar(
        select(Appointment)
        .join(Collaboration, Collaboration.id == Appointment.collaboration_id)
        .where(Appointment.id == appointment_id, Collaboration.client_id == user.id)
        .with_for_update(of=Appointment)
    )
    if appointment is None:
        raise HTTPException(status.HTTP_404_NOT_FOUND, "Termin ne postoji.")
    return appointment


def require_open(appointment: Appointment) -> None:
    if appointment.status not in OPEN:
        raise HTTPException(status.HTTP_409_CONFLICT, "Termin je već održan ili otkazan.")


def check_slot(
    db: DbSession,
    collaboration: Collaboration,
    data: AppointmentIn,
    ignore_id: int = 0,
) -> None:
    """Trener može da radi sa više klijenata odjednom, ali isti klijent ne može na dva termina."""
    if data.starts_at <= datetime.now(timezone.utc):
        raise HTTPException(status.HTTP_422_UNPROCESSABLE_CONTENT, "Termin mora biti u budućnosti.")
    if data.workout_id is not None:
        workout = db.get(Workout, data.workout_id)
        if workout is None or workout.user_id != collaboration.client_id:
            raise HTTPException(status.HTTP_404_NOT_FOUND, "Trening ne postoji.")
    # Zaključavanje sprečava da dva istovremena zahteva zauzmu isto vreme
    db.execute(
        select(Collaboration.id).where(Collaboration.id == collaboration.id).with_for_update()
    )
    busy = db.scalar(
        select(Appointment.id)
        .where(
            Appointment.collaboration_id == collaboration.id,
            Appointment.id != ignore_id,
            Appointment.status.in_(OPEN),
            Appointment.starts_at < data.ends_at,
            Appointment.ends_at > data.starts_at,
        )
        .limit(1)
    )
    if busy:
        raise HTTPException(status.HTTP_409_CONFLICT, "Ovaj klijent već ima termin u to vreme.")


# ---------- TRENER ----------


@router.get("/trainer/appointments")
def trainer_calendar(
    trainer: CurrentTrainer, db: DbSession, dates: Period
) -> list[AppointmentOut]:
    rows = db.execute(
        select(Appointment, User)
        .join(Collaboration, Collaboration.id == Appointment.collaboration_id)
        .join(User, User.id == Collaboration.client_id)
        .where(
            Collaboration.trainer_id == trainer.id,
            Appointment.ends_at > dates[0],
            Appointment.starts_at < dates[1],
        )
        .options(selectinload(Appointment.workout))
        .order_by(Appointment.starts_at, Appointment.id)
    )
    return [to_out(appointment, full_name(client)) for appointment, client in rows]


@router.post(
    "/trainer/clients/{collaboration_id}/appointments", status_code=status.HTTP_201_CREATED
)
def create_appointment(
    data: AppointmentIn,
    collaboration: ActiveClient,
    user: CurrentUser,
    db: DbSession,
) -> AppointmentOut:
    check_slot(db, collaboration, data)
    appointment = Appointment(
        collaboration_id=collaboration.id,
        status=AppointmentStatus.pending,
        **data.model_dump(exclude={"template_id"}),
    )
    client = db.get_one(User, collaboration.client_id)
    if data.template_id is not None:
        attach_training(db, appointment, client, user, data.template_id)
    db.add(appointment)
    notifications.tell_client(db, collaboration.client_id, user, "novi_termin", "Novi termin")
    db.commit()
    return to_out(appointment, full_name(client))


@router.put("/trainer/appointments/{appointment_id}")
def change_appointment(
    appointment_id: int,
    data: AppointmentIn,
    trainer: CurrentTrainer,
    user: CurrentUser,
    db: DbSession,
) -> AppointmentOut:
    """Ako se promeni vreme, mesto ili trening, klijent mora ponovo da potvrdi."""
    appointment = lock_for_trainer(db, trainer, appointment_id)
    require_open(appointment)
    collaboration = db.get_one(Collaboration, appointment.collaboration_id)
    check_slot(db, collaboration, data, ignore_id=appointment.id)
    client = db.get_one(User, collaboration.client_id)
    needs_confirmation = data.template_id is not None or any(
        getattr(appointment, name) != getattr(data, name)
        for name in ("starts_at", "ends_at", "location")
    )
    if data.template_id is not None or data.workout_id != appointment.workout_id:
        detach_training(db, appointment)
        db.flush()
        appointment.workout_id = data.workout_id
    for name, value in data.model_dump(exclude={"template_id", "workout_id"}).items():
        setattr(appointment, name, value)
    if data.template_id is not None:
        attach_training(db, appointment, client, user, data.template_id)
    if needs_confirmation:
        appointment.status = AppointmentStatus.pending
    db.flush()
    sync_training(db, appointment)
    notifications.tell_client(
        db, collaboration.client_id, user, "termin_izmenjen", "Izmenjen termin"
    )
    db.commit()
    return to_out(appointment, full_name(client))


@router.post(
    "/trainer/appointments/{appointment_id}/cancel", status_code=status.HTTP_204_NO_CONTENT
)
def trainer_cancel(
    appointment_id: int, trainer: CurrentTrainer, user: CurrentUser, db: DbSession
) -> None:
    appointment = lock_for_trainer(db, trainer, appointment_id)
    require_open(appointment)
    appointment.status = AppointmentStatus.cancelled
    detach_training(db, appointment)
    client_id = db.get_one(Collaboration, appointment.collaboration_id).client_id
    notifications.tell_client(db, client_id, user, "termin_otkazan", "Otkazan termin")
    db.commit()


@router.post(
    "/trainer/appointments/{appointment_id}/done", status_code=status.HTTP_204_NO_CONTENT
)
def mark_done(appointment_id: int, trainer: CurrentTrainer, db: DbSession) -> None:
    appointment = lock_for_trainer(db, trainer, appointment_id)
    require_open(appointment)
    if appointment.starts_at > datetime.now(timezone.utc):
        raise HTTPException(status.HTTP_409_CONFLICT, "Termin još nije počeo.")
    appointment.status = AppointmentStatus.done
    # Termin je održan, pa klijent može da upiše trening i ako ga nije stigao da potvrdi
    sync_training(db, appointment)
    db.commit()


# ---------- KLIJENT ----------


@router.get("/appointments")
def my_appointments(
    user: CurrentUser,
    db: DbSession,
    dates: Period,
    include_cancelled: Annotated[bool, Query()] = False,
) -> list[AppointmentOut]:
    rows = db.execute(
        select(Appointment, Collaboration.trainer_id)
        .join(Collaboration, Collaboration.id == Appointment.collaboration_id)
        .where(
            Collaboration.client_id == user.id,
            Appointment.ends_at > dates[0],
            Appointment.starts_at < dates[1],
            or_(include_cancelled, Appointment.status != AppointmentStatus.cancelled),
        )
        .options(selectinload(Appointment.workout))
        .order_by(Appointment.starts_at, Appointment.id)
    ).all()
    names = {
        trainer_id: full_name(trainer_user(db, trainer_id))
        for trainer_id in {trainer_id for _, trainer_id in rows}
    }
    return [to_out(appointment, names[trainer_id]) for appointment, trainer_id in rows]


@router.post("/appointments/{appointment_id}/confirm", status_code=status.HTTP_204_NO_CONTENT)
def confirm(appointment_id: int, user: CurrentUser, db: DbSession) -> None:
    appointment = lock_for_client(db, user, appointment_id)
    if appointment.status != AppointmentStatus.pending:
        raise HTTPException(status.HTTP_409_CONFLICT, "Termin ne čeka potvrdu.")
    appointment.status = AppointmentStatus.confirmed
    sync_training(db, appointment)
    notifications.tell_trainer(db, user, "termin_potvrdjen", "Potvrđen termin")
    db.commit()


@router.post("/appointments/{appointment_id}/cancel", status_code=status.HTTP_204_NO_CONTENT)
def client_cancel(appointment_id: int, user: CurrentUser, db: DbSession) -> None:
    appointment = lock_for_client(db, user, appointment_id)
    require_open(appointment)
    if appointment.starts_at <= datetime.now(timezone.utc):
        raise HTTPException(status.HTTP_409_CONFLICT, "Termin je već počeo.")
    appointment.status = AppointmentStatus.cancelled
    detach_training(db, appointment)
    notifications.tell_trainer(db, user, "termin_otkazan", "Otkazan termin")
    db.commit()
