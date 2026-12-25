"""Poruke između klijenta i trenera. Mogu da se šalju i posle završetka saradnje."""

from dataclasses import dataclass
from typing import Annotated

from fastapi import APIRouter, BackgroundTasks, HTTPException, Query, status
from sqlalchemy import and_, func, or_, select, update
from sqlalchemy.dialects.postgresql import insert

from app.dependencies import CurrentUser, DbSession
from app.models import (
    Collaboration,
    Conversation,
    ConversationKind,
    Message,
    NotificationSettings,
    TrainerProfile,
    User,
)
from app.schemas.messages import ConversationOut, ConversationStart, MessageIn, MessageOut
from app.services import emails, limits

router = APIRouter(prefix="/conversations", tags=["Poruke"])


@dataclass
class Chat:
    """Razgovor iz ugla prijavljenog korisnika."""

    conversation: Conversation
    other: User
    i_am_trainer: bool

    @property
    def blocked_by_me(self) -> bool:
        c = self.conversation
        return c.blocked_by_trainer if self.i_am_trainer else c.blocked_by_client

    @property
    def can_send(self) -> bool:
        c = self.conversation
        return self.other.is_active and not (c.blocked_by_client or c.blocked_by_trainer)


def find_chats(db: DbSession, user: User, conversation_id: int | None = None) -> list[Chat]:
    """Vraća samo razgovore u kojima korisnik učestvuje, kao klijent ili kao trener."""
    query = (
        select(Conversation, TrainerProfile.user_id)
        .join(TrainerProfile, TrainerProfile.id == Conversation.trainer_id)
        .where(
            Conversation.kind == ConversationKind.trainer,
            or_(Conversation.client_id == user.id, TrainerProfile.user_id == user.id),
        )
    )
    if conversation_id is not None:
        query = query.where(Conversation.id == conversation_id)
    rows = db.execute(query).all()
    other_ids = {
        conversation.client_id if trainer_user_id == user.id else trainer_user_id
        for conversation, trainer_user_id in rows
    }
    others = {u.id: u for u in db.scalars(select(User).where(User.id.in_(other_ids)))}
    chats = []
    for conversation, trainer_user_id in rows:
        i_am_trainer = trainer_user_id == user.id
        other_id = conversation.client_id if i_am_trainer else trainer_user_id
        chats.append(Chat(conversation, others[other_id], i_am_trainer))
    return chats


def get_chat(db: DbSession, user: User, conversation_id: int) -> Chat:
    chats = find_chats(db, user, conversation_id)
    if not chats:
        raise HTTPException(status.HTTP_404_NOT_FOUND, "Razgovor ne postoji.")
    return chats[0]


def to_conversations_out(db: DbSession, user: User, chats: list[Chat]) -> list[ConversationOut]:
    ids = [chat.conversation.id for chat in chats]
    last = {
        m.conversation_id: m
        for m in db.scalars(
            select(Message)
            .where(Message.conversation_id.in_(ids))
            .distinct(Message.conversation_id)
            .order_by(Message.conversation_id, Message.id.desc())
        )
    }
    unread = dict(
        db.execute(
            select(Message.conversation_id, func.count())
            .where(
                Message.conversation_id.in_(ids),
                Message.sender_id != user.id,
                Message.read_at.is_(None),
            )
            .group_by(Message.conversation_id)
        ).all()
    )
    active = dict(
        db.execute(
            select(Conversation.id, Collaboration.id)
            .join(
                Collaboration,
                and_(
                    Collaboration.client_id == Conversation.client_id,
                    Collaboration.trainer_id == Conversation.trainer_id,
                ),
            )
            .where(Conversation.id.in_(ids), Collaboration.ended_at.is_(None))
        ).all()
    )
    result = []
    for chat in chats:
        message = last.get(chat.conversation.id)
        result.append(
            ConversationOut(
                id=chat.conversation.id,
                i_am_trainer=chat.i_am_trainer,
                other_name=f"{chat.other.first_name} {chat.other.last_name}".strip(),
                other_avatar_url=chat.other.profile.avatar_url,
                trainer_id=chat.conversation.trainer_id,
                collaboration_id=active.get(chat.conversation.id),
                last_message=message.body[:120] if message else None,
                last_message_mine=message is not None and message.sender_id == user.id,
                last_message_at=message.created_at if message else None,
                unread_count=unread.get(chat.conversation.id, 0),
                can_send=chat.can_send,
                blocked_by_me=chat.blocked_by_me,
            )
        )
    return result


def to_message_out(message: Message, user: User) -> MessageOut:
    return MessageOut(
        id=message.id,
        body=message.body,
        is_mine=message.sender_id == user.id,
        created_at=message.created_at,
        read_at=message.read_at,
    )


@router.get("")
def list_conversations(
    user: CurrentUser, db: DbSession, as_trainer: bool | None = None
) -> list[ConversationOut]:
    """Najnoviji razgovori prvo. `as_trainer` bira samo trenerske ili samo klijentske."""
    chats = [
        chat
        for chat in find_chats(db, user)
        if as_trainer is None or chat.i_am_trainer == as_trainer
    ]
    created = {chat.conversation.id: chat.conversation.created_at for chat in chats}
    conversations = to_conversations_out(db, user, chats)
    return sorted(conversations, key=lambda c: c.last_message_at or created[c.id], reverse=True)


@router.post("")
def open_conversation(
    data: ConversationStart, user: CurrentUser, db: DbSession
) -> ConversationOut:
    """Dugme „Pošalji poruku“: vraća postojeći razgovor ili otvara novi.

    Mogu da se dopisuju samo klijent i trener koji sarađuju ili su sarađivali.
    """
    row = db.execute(
        select(Collaboration.client_id, Collaboration.trainer_id)
        .join(TrainerProfile, TrainerProfile.id == Collaboration.trainer_id)
        .where(
            Collaboration.id == data.collaboration_id,
            or_(Collaboration.client_id == user.id, TrainerProfile.user_id == user.id),
        )
    ).first()
    if row is None:
        raise HTTPException(status.HTTP_404_NOT_FOUND, "Saradnja ne postoji.")
    pair = {"client_id": row.client_id, "trainer_id": row.trainer_id}
    db.execute(insert(Conversation).values(**pair).on_conflict_do_nothing())
    db.commit()
    conversation_id = db.scalar(select(Conversation.id).filter_by(**pair))
    return to_conversations_out(db, user, [get_chat(db, user, conversation_id)])[0]


@router.get("/{conversation_id}/messages")
def list_messages(
    conversation_id: int,
    user: CurrentUser,
    db: DbSession,
    before_id: int | None = None,
    after_id: int | None = None,
    limit: Annotated[int, Query(ge=1, le=100)] = 50,
) -> list[MessageOut]:
    """Od najstarije ka najnovijoj.

    before_id: starije poruke, kada korisnik skroluje nagore
    after_id:  samo nove poruke, za osvežavanje otvorenog razgovora
    """
    chat = get_chat(db, user, conversation_id)
    query = select(Message).where(Message.conversation_id == chat.conversation.id)
    if before_id is not None:
        query = query.where(Message.id < before_id)
    if after_id is not None:
        messages = db.scalars(
            query.where(Message.id > after_id).order_by(Message.id).limit(limit)
        ).all()
    else:
        messages = db.scalars(query.order_by(Message.id.desc()).limit(limit)).all()[::-1]
    return [to_message_out(m, user) for m in messages]


@router.post("/{conversation_id}/messages", status_code=status.HTTP_201_CREATED)
def send_message(
    conversation_id: int,
    data: MessageIn,
    user: CurrentUser,
    db: DbSession,
    tasks: BackgroundTasks,
) -> MessageOut:
    limits.require(db, "message", str(user.id), limit=60, minutes=10)
    chat = get_chat(db, user, conversation_id)
    if not chat.can_send:
        raise HTTPException(
            status.HTTP_403_FORBIDDEN, "U ovom razgovoru trenutno ne mogu da se šalju poruke."
        )
    # Email ide samo za prvu nepročitanu poruku, da ih ne stigne deset zaredom
    already_waiting = db.scalar(
        select(Message.id)
        .where(
            Message.conversation_id == chat.conversation.id,
            Message.sender_id == user.id,
            Message.read_at.is_(None),
        )
        .limit(1)
    )
    message = Message(conversation_id=chat.conversation.id, sender_id=user.id, body=data.body)
    db.add(message)
    db.commit()
    settings = db.get(NotificationSettings, chat.other.id)
    if not already_waiting and chat.other.email_verified_at and settings and settings.new_message:
        tasks.add_task(emails.send_email, *emails.new_message_email(chat.other, chat.i_am_trainer))
    return to_message_out(message, user)


@router.post("/{conversation_id}/read", status_code=status.HTTP_204_NO_CONTENT)
def mark_read(conversation_id: int, user: CurrentUser, db: DbSession) -> None:
    """Frontend poziva kada korisnik otvori razgovor."""
    chat = get_chat(db, user, conversation_id)
    db.execute(
        update(Message)
        .where(
            Message.conversation_id == chat.conversation.id,
            Message.sender_id != user.id,
            Message.read_at.is_(None),
        )
        .values(read_at=func.now())
    )
    db.commit()


def set_block(db: DbSession, user: User, conversation_id: int, blocked: bool) -> None:
    chat = get_chat(db, user, conversation_id)
    if chat.i_am_trainer:
        chat.conversation.blocked_by_trainer = blocked
    else:
        chat.conversation.blocked_by_client = blocked
    db.commit()


@router.post("/{conversation_id}/block", status_code=status.HTTP_204_NO_CONTENT)
def block(conversation_id: int, user: CurrentUser, db: DbSession) -> None:
    """Zaustavlja slanje poruka u oba smera. Stare poruke ostaju vidljive."""
    set_block(db, user, conversation_id, True)


@router.delete("/{conversation_id}/block", status_code=status.HTTP_204_NO_CONTENT)
def unblock(conversation_id: int, user: CurrentUser, db: DbSession) -> None:
    """Skida samo svoju blokadu, a ne i blokadu druge strane."""
    set_block(db, user, conversation_id, False)
