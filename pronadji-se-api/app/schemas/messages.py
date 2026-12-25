"""Oblik podataka za poruke i obaveštenja."""

from datetime import datetime

from pydantic import BaseModel, ConfigDict

from app.schemas.trainers import text_field


class ConversationStart(BaseModel):
    collaboration_id: int


class ConversationOut(BaseModel):
    id: int
    # Da li sam u ovom razgovoru trener (true) ili klijent (false)
    i_am_trainer: bool
    other_name: str
    other_avatar_url: str | None
    # Za link ka profilu trenera
    trainer_id: int
    # Prazno kada saradnja više ne traje
    collaboration_id: int | None
    last_message: str | None
    last_message_mine: bool
    last_message_at: datetime | None
    unread_count: int
    can_send: bool
    blocked_by_me: bool


class MessageIn(BaseModel):
    body: text_field(4000)


class MessageOut(BaseModel):
    id: int
    body: str
    is_mine: bool
    created_at: datetime
    read_at: datetime | None


class NotificationOut(BaseModel):
    model_config = ConfigDict(from_attributes=True)

    id: int
    type: str
    title: str
    link: str | None
    created_at: datetime
    read_at: datetime | None


class UnreadOut(BaseModel):
    """Brojevi za oznake u meniju. Trener ima odvojene brojeve za svoj panel."""

    messages: int
    notifications: int
    trainer_messages: int
    trainer_notifications: int


class SettingsOut(BaseModel):
    model_config = ConfigDict(from_attributes=True)

    new_message: bool
    request_status: bool
    measurement_reminder: bool


class SettingsUpdate(BaseModel):
    """Šalju se samo polja koja se menjaju."""

    model_config = ConfigDict(extra="forbid")

    new_message: bool = None
    request_status: bool = None
    measurement_reminder: bool = None
