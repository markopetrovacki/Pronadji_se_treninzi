"""Saradnja iz ugla trenera: zahtevi, klijenti, merenja i beleške."""

from typing import Annotated

from fastapi import APIRouter, BackgroundTasks, Depends, HTTPException, Query, status
from sqlalchemy import func, select

from app.dependencies import CurrentTrainer, CurrentUser, DbSession
from app.models import (
    BodyMeasurement,
    Collaboration,
    CollaborationRequest,
    ConsentType,
    RequestStatus,
    SharingScope,
    TrainerNote,
    User,
)
from app.schemas.collaborations import (
    ClientCard,
    ClientListItem,
    ClientPage,
    FormerClient,
    NoteIn,
    NoteOut,
    PanelSummary,
    RejectIn,
    TrainerRequestOut,
)
from app.schemas.measurements import ClientMeasurementOut, MeasurementCreate, MeasurementOut
from app.services import collaborations as service
from app.services import emails, notifications, trainer_panel
from app.services.consents import active_consent
from app.services.measurements import check_measurement, to_measurement_out
from app.services.sharing import (
    filter_measurement,
    granted_scopes,
    shared_measurements,
    visible_scopes,
)

router = APIRouter(prefix="/trainer", tags=["Saradnja (trener)"])


@router.get("/summary")
def get_summary(trainer: CurrentTrainer, db: DbSession) -> PanelSummary:
    return trainer_panel.get_summary(db, trainer)


# ---------- ZAHTEVI ----------


def to_request_out(db: DbSession, request: CollaborationRequest) -> TrainerRequestOut:
    client = db.get_one(User, request.client_id)
    # Povrede su osetljiv podatak: vide se samo dok zahtev čeka i dok saglasnost važi
    show_injuries = request.status == RequestStatus.pending and active_consent(
        db, client.id, ConsentType.body_data
    )
    collaboration_id = db.scalar(
        select(Collaboration.id).where(
            Collaboration.request_id == request.id, Collaboration.ended_at.is_(None)
        )
    )
    return TrainerRequestOut(
        id=request.id,
        first_name=client.first_name,
        last_name=client.last_name,
        avatar_url=client.profile.avatar_url,
        message=request.message,
        goal=request.goal,
        experience=request.experience,
        days_per_week=request.days_per_week,
        mode=request.mode,
        available_times=request.available_times,
        injuries=request.injuries if show_injuries else None,
        will_share=sorted(granted_scopes(db, request.id)),
        status=request.status,
        trainer_reply=request.trainer_reply,
        created_at=request.created_at,
        seen_at=request.seen_at,
        collaboration_id=collaboration_id,
    )


@router.get("/requests")
def list_requests(
    trainer: CurrentTrainer,
    db: DbSession,
    request_status: Annotated[RequestStatus, Query(alias="status")] = RequestStatus.pending,
    limit: Annotated[int, Query(ge=1, le=50)] = 20,
    offset: Annotated[int, Query(ge=0)] = 0,
) -> list[TrainerRequestOut]:
    requests = db.scalars(
        select(CollaborationRequest)
        .where(
            CollaborationRequest.trainer_id == trainer.id,
            CollaborationRequest.status == request_status,
        )
        .order_by(CollaborationRequest.id.desc())
        .limit(limit)
        .offset(offset)
    ).all()
    return [to_request_out(db, r) for r in requests]


@router.post("/requests/{request_id}/seen")
def mark_seen(request_id: int, trainer: CurrentTrainer, db: DbSession) -> TrainerRequestOut:
    """Frontend poziva kada trener otvori zahtev."""
    request = db.get(CollaborationRequest, request_id)
    if request is None or request.trainer_id != trainer.id:
        raise HTTPException(status.HTTP_404_NOT_FOUND, "Zahtev ne postoji.")
    if request.seen_at is None:
        request.seen_at = func.now()
        db.commit()
    return to_request_out(db, request)


def send_answer_email(db: DbSession, request_id: int, tasks: BackgroundTasks) -> None:
    client = db.get_one(User, db.get_one(CollaborationRequest, request_id).client_id)
    if notifications.wants_request_email(db, client):
        tasks.add_task(emails.send_email, *emails.request_answered_email(client))


@router.post("/requests/{request_id}/accept", status_code=status.HTTP_201_CREATED)
def accept_request(
    request_id: int, trainer: CurrentTrainer, db: DbSession, tasks: BackgroundTasks
) -> ClientPage:
    collaboration = service.accept_request(db, trainer, request_id)
    send_answer_email(db, request_id, tasks)
    return to_client_page(db, collaboration)


@router.post("/requests/{request_id}/reject", status_code=status.HTTP_204_NO_CONTENT)
def reject_request(
    request_id: int,
    data: RejectIn,
    trainer: CurrentTrainer,
    db: DbSession,
    tasks: BackgroundTasks,
) -> None:
    service.reject_request(db, trainer, request_id, data.reply)
    send_answer_email(db, request_id, tasks)


# ---------- KLIJENTI ----------


def get_active_client(
    collaboration_id: int, trainer: CurrentTrainer, db: DbSession
) -> Collaboration:
    """Propušta samo trenera iz ove saradnje, i samo dok ona traje."""
    collaboration = db.get(Collaboration, collaboration_id)
    if (
        collaboration is None
        or collaboration.trainer_id != trainer.id
        or collaboration.ended_at is not None
    ):
        raise HTTPException(status.HTTP_404_NOT_FOUND, "Klijent ne postoji.")
    return collaboration


ActiveClient = Annotated[Collaboration, Depends(get_active_client)]


def to_client_card(
    client: User, collaboration: Collaboration, request: CollaborationRequest
) -> ClientCard:
    return ClientCard(
        collaboration_id=collaboration.id,
        first_name=client.first_name,
        last_name=client.last_name,
        avatar_url=client.profile.avatar_url,
        # Dok klijent ne izabere cilj u profilu, važi onaj iz zahteva
        goal=client.profile.goal or request.goal,
        started_at=collaboration.started_at,
    )


def to_client_page(db: DbSession, collaboration: Collaboration) -> ClientPage:
    client = db.get_one(User, collaboration.client_id)
    profile = client.profile
    scopes = visible_scopes(db, collaboration)
    has_consent = active_consent(db, client.id, ConsentType.body_data) is not None
    request = db.get_one(CollaborationRequest, collaboration.request_id)
    latest = shared_measurements(db, client, scopes, limit=1)
    return ClientPage(
        **to_client_card(client, collaboration, request).model_dump(),
        figure=profile.figure,
        experience=profile.experience,
        days_per_week=profile.days_per_week,
        place=profile.place,
        injuries=request.injuries if has_consent else None,
        shared=sorted(scopes),
        phone=profile.phone if SharingScope.phone in scopes else None,
        height_cm=profile.height_cm if SharingScope.weight_height in scopes else None,
        latest_measurement=latest[0] if latest else None,
    )


@router.get("/clients")
def list_clients(trainer: CurrentTrainer, db: DbSession) -> list[ClientListItem]:
    return trainer_panel.list_clients(db, trainer)


@router.get("/clients/{collaboration_id}")
def get_client(collaboration: ActiveClient, db: DbSession) -> ClientPage:
    return to_client_page(db, collaboration)


@router.get("/clients/{collaboration_id}/measurements")
def list_client_measurements(
    collaboration: ActiveClient,
    db: DbSession,
    limit: Annotated[int, Query(ge=1, le=100)] = 50,
    offset: Annotated[int, Query(ge=0)] = 0,
) -> list[ClientMeasurementOut]:
    """Vraća samo ono što je klijent podelio, ostala polja su prazna."""
    client = db.get_one(User, collaboration.client_id)
    return shared_measurements(db, client, visible_scopes(db, collaboration), limit, offset)


@router.post("/clients/{collaboration_id}/measurements", status_code=status.HTTP_201_CREATED)
def add_client_measurement(
    data: MeasurementCreate, collaboration: ActiveClient, user: CurrentUser, db: DbSession
) -> MeasurementOut:
    """Trener upisuje merenje klijentu. Potrebna je dozvola `measurements`."""
    scopes = visible_scopes(db, collaboration)
    if SharingScope.measurements not in scopes:
        raise HTTPException(status.HTTP_403_FORBIDDEN, "Klijent nije podelio merenja sa tobom.")
    measurement = BodyMeasurement(
        user_id=collaboration.client_id, entered_by=user.id, **data.model_dump()
    )
    if error := check_measurement(measurement):
        raise HTTPException(status.HTTP_422_UNPROCESSABLE_CONTENT, error)
    db.add(measurement)
    notifications.tell_client(
        db, collaboration.client_id, user, "nova_merenja", "Upisano je novo merenje"
    )
    db.commit()
    client = db.get_one(User, collaboration.client_id)
    return filter_measurement(to_measurement_out(measurement, client.profile.height_cm), scopes)


@router.post("/clients/{collaboration_id}/end", status_code=status.HTTP_204_NO_CONTENT)
def end_collaboration(collaboration: ActiveClient, user: CurrentUser, db: DbSession) -> None:
    service.end_collaboration(db, collaboration, user)


# ---------- BELEŠKE (vidi ih samo trener, i posle prekida saradnje) ----------


def get_own_collaboration(
    collaboration_id: int, trainer: CurrentTrainer, db: DbSession
) -> Collaboration:
    """Propušta i završene saradnje. Koristi se SAMO za beleške, nikad za podatke klijenta."""
    collaboration = db.get(Collaboration, collaboration_id)
    if collaboration is None or collaboration.trainer_id != trainer.id:
        raise HTTPException(status.HTTP_404_NOT_FOUND, "Saradnja ne postoji.")
    return collaboration


OwnCollaboration = Annotated[Collaboration, Depends(get_own_collaboration)]


@router.get("/former-clients")
def list_former_clients(
    trainer: CurrentTrainer,
    db: DbSession,
    limit: Annotated[int, Query(ge=1, le=100)] = 50,
    offset: Annotated[int, Query(ge=0)] = 0,
) -> list[FormerClient]:
    note_count = (
        select(func.count())
        .select_from(TrainerNote)
        .where(TrainerNote.collaboration_id == Collaboration.id)
        .scalar_subquery()
    )
    rows = db.execute(
        select(User, Collaboration, note_count)
        .join(Collaboration, Collaboration.client_id == User.id)
        .where(Collaboration.trainer_id == trainer.id, Collaboration.ended_at.is_not(None))
        .order_by(Collaboration.ended_at.desc(), Collaboration.id.desc())
        .limit(limit)
        .offset(offset)
    )
    return [
        FormerClient(
            collaboration_id=collaboration.id,
            first_name=client.first_name,
            last_name=client.last_name,
            started_at=collaboration.started_at,
            ended_at=collaboration.ended_at,
            note_count=count,
        )
        for client, collaboration, count in rows
    ]


@router.get("/clients/{collaboration_id}/notes")
def list_notes(collaboration: OwnCollaboration, db: DbSession) -> list[NoteOut]:
    return db.scalars(
        select(TrainerNote)
        .where(TrainerNote.collaboration_id == collaboration.id)
        .order_by(TrainerNote.id.desc())
    ).all()


@router.post("/clients/{collaboration_id}/notes", status_code=status.HTTP_201_CREATED)
def add_note(data: NoteIn, collaboration: ActiveClient, db: DbSession) -> NoteOut:
    """Nova beleška može da se doda samo dok saradnja traje."""
    note = TrainerNote(collaboration_id=collaboration.id, body=data.body)
    db.add(note)
    db.commit()
    return note


@router.delete(
    "/clients/{collaboration_id}/notes/{note_id}", status_code=status.HTTP_204_NO_CONTENT
)
def delete_note(note_id: int, collaboration: OwnCollaboration, db: DbSession) -> None:
    note = db.get(TrainerNote, note_id)
    if note is None or note.collaboration_id != collaboration.id:
        raise HTTPException(status.HTTP_404_NOT_FOUND, "Beleška ne postoji.")
    db.delete(note)
    db.commit()
