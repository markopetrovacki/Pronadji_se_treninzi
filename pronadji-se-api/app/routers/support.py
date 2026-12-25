"""Forma „Podeli svoje mišljenje“ i razgovor sa timom sajta."""

from typing import Annotated

from fastapi import APIRouter, BackgroundTasks, Query, Request, status
from sqlalchemy import func, select, update
from sqlalchemy.orm import Session

from app.dependencies import CurrentUser, DbSession, OptionalUser
from app.models import Conversation, ConversationKind, Feedback, Message, User
from app.schemas.content import FeedbackIn, SupportMessageOut
from app.schemas.messages import MessageIn
from app.services import emails, limits

router = APIRouter(tags=["Podrška"])


def support_messages(
    db: Session, conversation_id: int, before_id: int | None, limit: int
) -> list[SupportMessageOut]:
    query = select(Message).where(Message.conversation_id == conversation_id)
    if before_id is not None:
        query = query.where(Message.id < before_id)
    rows = db.scalars(query.order_by(Message.id.desc()).limit(limit)).all()[::-1]
    return [to_support_out(m) for m in rows]


def to_support_out(message: Message) -> SupportMessageOut:
    return SupportMessageOut(
        id=message.id,
        body=message.body,
        from_team=message.sender_id is None,
        created_at=message.created_at,
        read_at=message.read_at,
    )


def own_support(db: Session, user: User) -> Conversation | None:
    return db.scalar(
        select(Conversation).where(
            Conversation.client_id == user.id, Conversation.kind == ConversationKind.support
        )
    )


@router.post("/feedback", status_code=status.HTTP_204_NO_CONTENT)
def send_feedback(
    data: FeedbackIn, user: OptionalUser, request: Request, db: DbSession, tasks: BackgroundTasks
) -> None:
    """Radi i bez prijave."""
    limits.require(db, "feedback-ip", limits.client_ip(request), limit=5, minutes=60)
    db.add(Feedback(user_id=user.id if user else None, **data.model_dump()))
    db.commit()
    tasks.add_task(
        emails.tell_admin,
        "Novi utisak o sajtu",
        f"Od: {data.email}\nTema: {data.topic}\n\n{data.message}",
    )


@router.get("/support/messages")
def list_support(
    user: CurrentUser,
    db: DbSession,
    before_id: int | None = None,
    limit: Annotated[int, Query(ge=1, le=100)] = 50,
) -> list[SupportMessageOut]:
    conversation = own_support(db, user)
    return support_messages(db, conversation.id, before_id, limit) if conversation else []


@router.post("/support/messages", status_code=status.HTTP_201_CREATED)
def write_to_team(
    data: MessageIn, user: CurrentUser, db: DbSession, tasks: BackgroundTasks
) -> SupportMessageOut:
    """Prva poruka sama otvara razgovor."""
    limits.require(db, "message", str(user.id), limit=60, minutes=10)
    # Zaključavanje sprečava da dva istovremena slanja otvore dva razgovora
    db.execute(select(User.id).where(User.id == user.id).with_for_update())
    conversation = own_support(db, user)
    if conversation is None:
        conversation = Conversation(client_id=user.id, kind=ConversationKind.support)
        db.add(conversation)
        db.flush()
    already_waiting = db.scalar(
        select(Message.id)
        .where(
            Message.conversation_id == conversation.id,
            Message.sender_id == user.id,
            Message.read_at.is_(None),
        )
        .limit(1)
    )
    message = Message(conversation_id=conversation.id, sender_id=user.id, body=data.body)
    db.add(message)
    db.commit()
    if not already_waiting:
        tasks.add_task(emails.tell_admin, "Novo pitanje za tim", "Poruka te čeka u admin delu.")
    return to_support_out(message)


@router.post("/support/read", status_code=status.HTTP_204_NO_CONTENT)
def mark_support_read(user: CurrentUser, db: DbSession) -> None:
    conversation = own_support(db, user)
    if conversation:
        db.execute(
            update(Message)
            .where(
                Message.conversation_id == conversation.id,
                Message.sender_id.is_(None),
                Message.read_at.is_(None),
            )
            .values(read_at=func.now())
        )
        db.commit()
