"""Saradnja iz ugla korisnika: zahtevi, dozvole i prekid."""

from fastapi import APIRouter, HTTPException, status
from sqlalchemy import select

from app.dependencies import CurrentUser, DbSession
from app.models import Collaboration, CollaborationRequest, TrainerProfile, User
from app.schemas.collaborations import (
    ClientRequestOut,
    CollaborationOut,
    CollaborationUpdate,
    RequestCreate,
)
from app.services import collaborations as service
from app.services.sharing import granted_scopes, set_scopes

router = APIRouter(tags=["Saradnja (korisnik)"])


def trainer_name(db: DbSession, trainer_id: int) -> str:
    user = db.scalar(
        select(User)
        .join(TrainerProfile, TrainerProfile.user_id == User.id)
        .where(TrainerProfile.id == trainer_id)
    )
    return f"{user.first_name} {user.last_name}".strip()


def to_request_out(db: DbSession, request: CollaborationRequest) -> ClientRequestOut:
    return ClientRequestOut(
        id=request.id,
        trainer_id=request.trainer_id,
        trainer_name=trainer_name(db, request.trainer_id),
        message=request.message,
        status=request.status,
        trainer_reply=request.trainer_reply,
        created_at=request.created_at,
        responded_at=request.responded_at,
    )


def to_collaboration_out(db: DbSession, collaboration: Collaboration) -> CollaborationOut:
    return CollaborationOut(
        id=collaboration.id,
        trainer_id=collaboration.trainer_id,
        trainer_name=trainer_name(db, collaboration.trainer_id),
        started_at=collaboration.started_at,
        shared=sorted(granted_scopes(db, collaboration.request_id)),
        count_weight_loss=collaboration.count_weight_loss,
    )


def get_active(db: DbSession, user: User) -> Collaboration:
    collaboration = service.active_collaboration(db, user.id)
    if collaboration is None:
        raise HTTPException(status.HTTP_404_NOT_FOUND, "Trenutno nemaš trenera.")
    return collaboration


@router.post("/collaboration-requests", status_code=status.HTTP_201_CREATED)
def send_request(data: RequestCreate, user: CurrentUser, db: DbSession) -> ClientRequestOut:
    return to_request_out(db, service.create_request(db, user, data))


@router.get("/collaboration-requests")
def list_own_requests(user: CurrentUser, db: DbSession) -> list[ClientRequestOut]:
    requests = db.scalars(
        select(CollaborationRequest)
        .where(CollaborationRequest.client_id == user.id)
        .order_by(CollaborationRequest.id.desc())
        .limit(50)
    ).all()
    return [to_request_out(db, r) for r in requests]


@router.post(
    "/collaboration-requests/{request_id}/withdraw", status_code=status.HTTP_204_NO_CONTENT
)
def withdraw_request(request_id: int, user: CurrentUser, db: DbSession) -> None:
    service.withdraw_request(db, user, request_id)


@router.get("/collaboration")
def get_collaboration(user: CurrentUser, db: DbSession) -> CollaborationOut:
    return to_collaboration_out(db, get_active(db, user))


@router.patch("/collaboration")
def update_collaboration(
    data: CollaborationUpdate, user: CurrentUser, db: DbSession
) -> CollaborationOut:
    collaboration = get_active(db, user)
    if data.share is not None:
        new_scopes = data.share - granted_scopes(db, collaboration.request_id)
        service.require_consent_for(db, user.id, new_scopes)
        set_scopes(db, collaboration.request_id, data.share)
    if data.count_weight_loss is not None:
        collaboration.count_weight_loss = data.count_weight_loss
    db.commit()
    return to_collaboration_out(db, collaboration)


@router.post("/collaboration/end", status_code=status.HTTP_204_NO_CONTENT)
def end_collaboration(user: CurrentUser, db: DbSession) -> None:
    service.end_collaboration(db, get_active(db, user), user)
