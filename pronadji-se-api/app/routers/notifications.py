"""Obaveštenja o dešavanjima i podešavanja obaveštenja."""

from typing import Annotated

from fastapi import APIRouter, HTTPException, Query, status
from sqlalchemy import func, or_, select, update

from app.dependencies import CurrentUser, DbSession
from app.models import (
    Conversation,
    ConversationKind,
    Message,
    Notification,
    NotificationSettings,
    TrainerProfile,
)
from app.schemas.messages import NotificationOut, SettingsOut, SettingsUpdate, UnreadOut

router = APIRouter(prefix="/notifications", tags=["Obaveštenja"])


# Obaveštenja za trenerski panel vode na adrese koje ovako počinju
FOR_TRAINER = Notification.link.startswith("/trener/")


def on_side(as_trainer: bool | None) -> tuple:
    """Uslov za obaveštenja jedne strane: trenerska, korisnička ili (None) sva."""
    if as_trainer is None:
        return ()
    return (FOR_TRAINER,) if as_trainer else (or_(Notification.link.is_(None), ~FOR_TRAINER),)


@router.get("")
def list_notifications(
    user: CurrentUser,
    db: DbSession,
    only_unread: bool = False,
    as_trainer: bool | None = None,
    limit: Annotated[int, Query(ge=1, le=100)] = 30,
    offset: Annotated[int, Query(ge=0)] = 0,
) -> list[NotificationOut]:
    query = select(Notification).where(Notification.user_id == user.id, *on_side(as_trainer))
    if only_unread:
        query = query.where(Notification.read_at.is_(None))
    return db.scalars(
        query.order_by(Notification.created_at.desc(), Notification.id.desc())
        .limit(limit)
        .offset(offset)
    ).all()


@router.get("/unread")
def count_unread(user: CurrentUser, db: DbSession) -> UnreadOut:
    i_am_client = Conversation.client_id == user.id
    messages, trainer_messages = db.execute(
        select(func.count().filter(i_am_client), func.count().filter(~i_am_client))
        .select_from(Message)
        .join(Conversation, Conversation.id == Message.conversation_id)
        .join(TrainerProfile, TrainerProfile.id == Conversation.trainer_id)
        .where(
            Conversation.kind == ConversationKind.trainer,
            or_(i_am_client, TrainerProfile.user_id == user.id),
            Message.sender_id != user.id,
            Message.read_at.is_(None),
        )
    ).one()
    total, trainer_notifications = db.execute(
        select(func.count(), func.count().filter(FOR_TRAINER))
        .select_from(Notification)
        .where(Notification.user_id == user.id, Notification.read_at.is_(None))
    ).one()
    return UnreadOut(
        messages=messages,
        notifications=total - trainer_notifications,
        trainer_messages=trainer_messages,
        trainer_notifications=trainer_notifications,
    )


@router.post("/read-all", status_code=status.HTTP_204_NO_CONTENT)
def mark_all_read(user: CurrentUser, db: DbSession, as_trainer: bool | None = None) -> None:
    db.execute(
        update(Notification)
        .where(
            Notification.user_id == user.id,
            Notification.read_at.is_(None),
            *on_side(as_trainer),
        )
        .values(read_at=func.now())
    )
    db.commit()


@router.post("/{notification_id}/read", status_code=status.HTTP_204_NO_CONTENT)
def mark_read(notification_id: int, user: CurrentUser, db: DbSession) -> None:
    notification = db.get(Notification, notification_id)
    if notification is None or notification.user_id != user.id:
        raise HTTPException(status.HTTP_404_NOT_FOUND, "Obaveštenje ne postoji.")
    if notification.read_at is None:
        notification.read_at = func.now()
        db.commit()


@router.get("/settings")
def get_settings(user: CurrentUser, db: DbSession) -> SettingsOut:
    return db.get_one(NotificationSettings, user.id)


@router.patch("/settings")
def update_settings(data: SettingsUpdate, user: CurrentUser, db: DbSession) -> SettingsOut:
    settings = db.get_one(NotificationSettings, user.id)
    for name, value in data.model_dump(exclude_unset=True).items():
        setattr(settings, name, value)
    db.commit()
    return settings
