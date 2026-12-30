"""Pravila za zahteve i saradnju."""

from fastapi import HTTPException, status
from sqlalchemy import delete, func, select, update
from sqlalchemy.exc import IntegrityError
from sqlalchemy.orm import Session

from app.models import (
    Appointment,
    AppointmentStatus,
    Collaboration,
    CollaborationRequest,
    ConsentType,
    RequestStatus,
    SharingScope,
    TrainerAvailability,
    TrainerProfile,
    User,
    WorkMode,
    Workout,
    WorkoutStatus,
)
from app.schemas.collaborations import RequestCreate
from app.services import notifications
from app.services.consents import active_consent
from app.services.sharing import BODY_SCOPES, granted_scopes, set_scopes


def conflict(message: str) -> HTTPException:
    return HTTPException(status.HTTP_409_CONFLICT, message)


def active_collaboration(db: Session, client_id: int) -> Collaboration | None:
    return db.scalar(
        select(Collaboration).where(
            Collaboration.client_id == client_id, Collaboration.ended_at.is_(None)
        )
    )


def require_consent_for(db: Session, user_id: int, share: set[SharingScope], injuries=None) -> None:
    if (share & BODY_SCOPES or injuries) and not active_consent(
        db, user_id, ConsentType.body_data
    ):
        raise HTTPException(
            status.HTTP_403_FORBIDDEN, "Prvo prihvati saglasnost za telesne podatke."
        )


def _lock_user(db: Session, user_id: int) -> None:
    """Drugi zahtevi za istog korisnika čekaju dok se ovaj ne završi."""
    db.execute(select(User.id).where(User.id == user_id).with_for_update())


def _lock_pending(db: Session, *conditions) -> CollaborationRequest:
    request = db.scalar(
        select(CollaborationRequest)
        .where(*conditions)
        .with_for_update()
        .execution_options(populate_existing=True)
    )
    if request is None:
        raise HTTPException(status.HTTP_404_NOT_FOUND, "Zahtev ne postoji.")
    if request.status != RequestStatus.pending:
        raise conflict("Na ovaj zahtev je već odgovoreno ili je povučen.")
    return request


def create_request(db: Session, client: User, data: RequestCreate) -> CollaborationRequest:
    trainer = db.scalar(
        select(TrainerProfile)
        .join(User, User.id == TrainerProfile.user_id)
        .where(
            TrainerProfile.id == data.trainer_id,
            TrainerProfile.is_published,
            User.is_active,
        )
    )
    if trainer is None:
        raise HTTPException(status.HTTP_404_NOT_FOUND, "Trener ne postoji.")
    if trainer.user_id == client.id:
        raise conflict("Ne možeš poslati zahtev samom sebi.")
    if trainer.availability == TrainerAvailability.full:
        raise conflict("Trener trenutno ne prima nove klijente.")
    works = trainer.works_online if data.mode == WorkMode.online else trainer.works_in_person
    if not works:
        raise conflict("Trener ne radi na izabrani način.")
    require_consent_for(db, client.id, data.share, data.injuries)

    _lock_user(db, client.id)
    if active_collaboration(db, client.id):
        raise conflict("Već imaš trenera. Prvo završi postojeću saradnju.")
    already_sent = db.scalar(
        select(CollaborationRequest.id).where(
            CollaborationRequest.client_id == client.id,
            CollaborationRequest.trainer_id == trainer.id,
            CollaborationRequest.status == RequestStatus.pending,
        )
    )
    if already_sent:
        raise conflict("Već si poslao/la zahtev ovom treneru.")

    request = CollaborationRequest(client_id=client.id, **data.model_dump(exclude={"share"}))
    db.add(request)
    db.flush()
    set_scopes(db, request.id, data.share)
    notifications.request_received(db, request, client)
    db.commit()
    return request


def update_request_share(
    db: Session, client: User, request_id: int, share: set[SharingScope]
) -> CollaborationRequest:
    """Dok trener ne odgovori, korisnik može da promeni šta će deliti."""
    request = _lock_pending(
        db, CollaborationRequest.id == request_id, CollaborationRequest.client_id == client.id
    )
    require_consent_for(db, client.id, share - granted_scopes(db, request.id))
    set_scopes(db, request.id, share)
    db.commit()
    return request


def withdraw_request(db: Session, client: User, request_id: int) -> None:
    request = _lock_pending(
        db, CollaborationRequest.id == request_id, CollaborationRequest.client_id == client.id
    )
    request.status = RequestStatus.withdrawn
    request.responded_at = func.now()
    db.commit()


def reject_request(db: Session, trainer: TrainerProfile, request_id: int, reply: str) -> None:
    request = _lock_pending(
        db, CollaborationRequest.id == request_id, CollaborationRequest.trainer_id == trainer.id
    )
    request.status = RequestStatus.rejected
    request.trainer_reply = reply
    request.responded_at = func.now()
    notifications.request_answered(db, request, accepted=False)
    db.commit()


def accept_request(db: Session, trainer: TrainerProfile, request_id: int) -> Collaboration:
    own_request = (
        CollaborationRequest.id == request_id,
        CollaborationRequest.trainer_id == trainer.id,
    )
    client_id = db.scalar(select(CollaborationRequest.client_id).where(*own_request))
    if client_id is None:
        raise HTTPException(status.HTTP_404_NOT_FOUND, "Zahtev ne postoji.")

    # Uvek istim redom: trener, klijent, zahtev. Tako dva prihvatanja ne mogu da se ukrste.
    db.refresh(trainer, with_for_update=True)
    _lock_user(db, client_id)
    request = _lock_pending(db, *own_request)

    if active_collaboration(db, client_id):
        raise conflict("Korisnik već ima trenera.")
    if trainer.max_clients is not None:
        active = db.scalar(
            select(func.count())
            .select_from(Collaboration)
            .where(Collaboration.trainer_id == trainer.id, Collaboration.ended_at.is_(None))
        )
        if active >= trainer.max_clients:
            raise conflict("Popunjen je najveći broj klijenata koji si postavio/la.")

    request.status = RequestStatus.accepted
    request.responded_at = func.now()
    collaboration = Collaboration(
        request_id=request.id, client_id=client_id, trainer_id=trainer.id
    )
    db.add(collaboration)
    # Korisnik sada ima trenera, pa se njegovi zahtevi drugim trenerima povlače
    db.execute(
        update(CollaborationRequest)
        .where(
            CollaborationRequest.client_id == client_id,
            CollaborationRequest.id != request.id,
            CollaborationRequest.status == RequestStatus.pending,
        )
        .values(status=RequestStatus.withdrawn, responded_at=func.now())
    )
    try:
        notifications.request_answered(db, request, accepted=True)
        db.commit()
    except IntegrityError:
        db.rollback()
        raise conflict("Korisnik već ima trenera.")
    return collaboration


def end_collaboration(db: Session, collaboration: Collaboration, ended_by: User) -> None:
    """Čim se upiše ended_at, trener gubi pristup podacima klijenta."""
    result = db.execute(
        update(Collaboration)
        .where(Collaboration.id == collaboration.id, Collaboration.ended_at.is_(None))
        .values(ended_at=func.now(), ended_by=ended_by.id)
    )
    if result.rowcount:
        # Budući termini nemaju smisla kad se saradnja završi
        db.execute(
            update(Appointment)
            .where(
                Appointment.collaboration_id == collaboration.id,
                Appointment.starts_at > func.now(),
                Appointment.status.in_([AppointmentStatus.pending, AppointmentStatus.confirmed]),
            )
            .values(status=AppointmentStatus.cancelled)
        )
        # Predlozi na koje klijent nije odgovorio nestaju, a prihvaćeni treninzi ostaju njegovi
        db.execute(
            delete(Workout).where(
                Workout.user_id == collaboration.client_id,
                Workout.status == WorkoutStatus.proposed,
            )
        )
        notifications.collaboration_ended(db, collaboration, ended_by)
    db.commit()
