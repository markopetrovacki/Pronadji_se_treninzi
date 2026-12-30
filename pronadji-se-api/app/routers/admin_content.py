"""Admin deo: pravo pisanja, istaknute objave, parkovi, utisci o sajtu i podrška."""

from typing import Annotated

from fastapi import APIRouter, Depends, HTTPException, Query, status
from sqlalchemy import delete, func, or_, select, update

from app.dependencies import DbSession, Tasks, get_current_admin
from app.models import (
    Conversation,
    ConversationKind,
    Feedback,
    Message,
    NotificationSettings,
    Park,
    ParkImage,
    Post,
    ReviewStatus,
    User,
)
from app.routers.support import support_messages, to_support_out
from app.schemas.content import (
    AdminUserOut,
    CloseAccount,
    EditorPostOut,
    Featured,
    FeedbackOut,
    ParkIn,
    ParkOut,
    SupportConversationOut,
    SupportMessageOut,
    WritingRight,
)
from app.schemas.extras import Decision
from app.schemas.messages import MessageIn
from app.services import emails, images, notifications
from app.services.notifications import full_name
from app.services.parks import save_park, to_parks_out
from app.services.posts import to_editor_out

# Provera važi za sve rute u ovom fajlu
router = APIRouter(prefix="/admin", tags=["Admin"], dependencies=[Depends(get_current_admin)])

Limit = Annotated[int, Query(ge=1, le=100)]
Offset = Annotated[int, Query(ge=0)]


def get_or_404(db: DbSession, model, item_id: int, message: str):
    item = db.get(model, item_id)
    if item is None:
        raise HTTPException(status.HTTP_404_NOT_FOUND, message)
    return item


# ---------- KORISNICI ----------


@router.get("/users")
def find_users(
    db: DbSession,
    search: Annotated[str | None, Query(max_length=80)] = None,
    only_writers: bool = False,
    only_closed: bool = False,
    limit: Limit = 20,
    offset: Offset = 0,
) -> list[AdminUserOut]:
    query = select(User)
    if search and (words := search.strip()):
        name = User.first_name + " " + User.last_name
        query = query.where(
            or_(
                User.email.icontains(words, autoescape=True),
                name.icontains(words, autoescape=True),
            )
        )
    if only_writers:
        query = query.where(User.can_write_posts)
    if only_closed:
        query = query.where(User.is_active.is_(False))
    return db.scalars(query.order_by(User.id).limit(limit).offset(offset)).all()


@router.patch("/users/{user_id}/writing-right")
def set_writing_right(user_id: int, data: WritingRight, db: DbSession) -> AdminUserOut:
    """Daje ili oduzima pravo da osoba piše i objavljuje svoje blog postove."""
    user = get_or_404(db, User, user_id, "Korisnik ne postoji.")
    user.can_write_posts = data.can_write_posts
    db.commit()
    return user


@router.post("/users/{user_id}/close")
def close_account(
    user_id: int, data: CloseAccount, db: DbSession, tasks: Tasks
) -> AdminUserOut:
    """Zatvara nalog koji krši pravila. Podaci ostaju, a osoba je odmah odjavljena svuda, ne može
    da se prijavi i njen trenerski profil se više ne vidi. Razlog joj stiže na email."""
    user = get_or_404(db, User, user_id, "Korisnik ne postoji.")
    if user.is_staff:
        raise HTTPException(
            status.HTTP_409_CONFLICT, "Nalog administratora ne može da se zatvori odavde."
        )
    if user.is_active:
        user.is_active = False
        user.session_version += 1
        db.commit()
        tasks.add_task(emails.send_email, *emails.account_closed_email(user, data.reason))
    return user


@router.post("/users/{user_id}/reopen")
def reopen_account(user_id: int, db: DbSession, tasks: Tasks) -> AdminUserOut:
    user = get_or_404(db, User, user_id, "Korisnik ne postoji.")
    if not user.is_active:
        user.is_active = True
        db.commit()
        tasks.add_task(emails.send_email, *emails.account_reopened_email(user))
    return user


@router.patch("/posts/{post_id}/featured")
def set_featured(post_id: int, data: Featured, db: DbSession) -> EditorPostOut:
    post = get_or_404(db, Post, post_id, "Objava ne postoji.")
    post.is_featured = data.is_featured
    db.commit()
    return to_editor_out(db, post)


# ---------- PARKOVI ----------


@router.get("/parks")
def list_parks(
    db: DbSession,
    park_status: Annotated[ReviewStatus, Query(alias="status")] = ReviewStatus.pending,
    limit: Limit = 50,
    offset: Offset = 0,
) -> list[ParkOut]:
    parks = db.scalars(
        select(Park).where(Park.status == park_status).order_by(Park.id).limit(limit).offset(offset)
    ).all()
    return to_parks_out(db, parks)


@router.post("/parks", status_code=status.HTTP_201_CREATED)
def add_park(data: ParkIn, db: DbSession) -> ParkOut:
    """Park koji doda administrator je odmah javan."""
    return to_parks_out(db, [save_park(db, Park(status=ReviewStatus.approved), data)])[0]


@router.put("/parks/{park_id}")
def edit_park(park_id: int, data: ParkIn, db: DbSession) -> ParkOut:
    park = get_or_404(db, Park, park_id, "Park ne postoji.")
    return to_parks_out(db, [save_park(db, park, data)])[0]


@router.post("/parks/{park_id}/decision", status_code=status.HTTP_204_NO_CONTENT)
def decide_park(park_id: int, data: Decision, db: DbSession) -> None:
    park = get_or_404(db, Park, park_id, "Park ne postoji.")
    park.status = ReviewStatus.approved if data.approve else ReviewStatus.rejected
    db.commit()


@router.delete("/parks/{park_id}/images")
def delete_park_image(park_id: int, url: str, db: DbSession) -> ParkOut:
    park = get_or_404(db, Park, park_id, "Park ne postoji.")
    removed = db.execute(
        delete(ParkImage).where(ParkImage.park_id == park.id, ParkImage.image_url == url)
    )
    db.commit()
    if removed.rowcount:
        images.remove(url)
    return to_parks_out(db, [park])[0]


# ---------- UTISCI O SAJTU ----------


@router.get("/feedback")
def list_feedback(db: DbSession, limit: Limit = 50, offset: Offset = 0) -> list[FeedbackOut]:
    return db.scalars(
        select(Feedback).order_by(Feedback.id.desc()).limit(limit).offset(offset)
    ).all()


@router.delete("/feedback/{feedback_id}", status_code=status.HTTP_204_NO_CONTENT)
def delete_feedback(feedback_id: int, db: DbSession) -> None:
    db.delete(get_or_404(db, Feedback, feedback_id, "Utisak ne postoji."))
    db.commit()


# ---------- PODRŠKA ----------


def get_support(conversation_id: int, db: DbSession) -> Conversation:
    """Administrator vidi samo razgovore sa timom, nikad poruke klijenata i trenera."""
    conversation = db.get(Conversation, conversation_id)
    if conversation is None or conversation.kind != ConversationKind.support:
        raise HTTPException(status.HTTP_404_NOT_FOUND, "Razgovor ne postoji.")
    return conversation


Support = Annotated[Conversation, Depends(get_support)]


@router.get("/support")
def list_support(
    db: DbSession, limit: Limit = 50, offset: Offset = 0
) -> list[SupportConversationOut]:
    last_id = (
        select(func.max(Message.id))
        .where(Message.conversation_id == Conversation.id)
        .scalar_subquery()
    )
    unread = (
        select(func.count())
        .select_from(Message)
        .where(
            Message.conversation_id == Conversation.id,
            Message.sender_id.is_not(None),
            Message.read_at.is_(None),
        )
        .correlate(Conversation)
        .scalar_subquery()
    )
    rows = db.execute(
        select(Conversation.id, User, Message.body, Message.created_at, unread)
        .join(User, User.id == Conversation.client_id)
        .join(Message, Message.id == last_id.correlate(Conversation))
        .where(Conversation.kind == ConversationKind.support)
        .order_by(Message.id.desc())
        .limit(limit)
        .offset(offset)
    )
    return [
        SupportConversationOut(
            id=conversation_id,
            user_name=full_name(user),
            user_email=user.email,
            last_message=body[:120],
            last_message_at=sent_at,
            unread_count=count,
        )
        for conversation_id, user, body, sent_at, count in rows
    ]


@router.get("/support/{conversation_id}/messages")
def read_support(
    conversation: Support, db: DbSession, before_id: int | None = None, limit: Limit = 50
) -> list[SupportMessageOut]:
    return support_messages(db, conversation.id, before_id, limit)


@router.post("/support/{conversation_id}/messages", status_code=status.HTTP_201_CREATED)
def answer_support(
    data: MessageIn, conversation: Support, db: DbSession, tasks: Tasks
) -> SupportMessageOut:
    """Odgovor stiže korisniku kao poruka tima, bez imena administratora."""
    # Email ide samo za prvi nepročitan odgovor, da ih ne stigne više zaredom
    already_waiting = db.scalar(
        select(Message.id)
        .where(
            Message.conversation_id == conversation.id,
            Message.sender_id.is_(None),
            Message.read_at.is_(None),
        )
        .limit(1)
    )
    message = Message(conversation_id=conversation.id, sender_id=None, body=data.body)
    db.add(message)
    notifications.support_answered(db, conversation.client_id)
    db.commit()
    user = db.get_one(User, conversation.client_id)
    settings = db.get(NotificationSettings, user.id)
    if not already_waiting and user.email_verified_at and settings and settings.new_message:
        tasks.add_task(emails.send_email, *emails.support_answered_email(user))
    return to_support_out(message)


@router.post("/support/{conversation_id}/read", status_code=status.HTTP_204_NO_CONTENT)
def mark_support_read(conversation: Support, db: DbSession) -> None:
    db.execute(
        update(Message)
        .where(
            Message.conversation_id == conversation.id,
            Message.sender_id.is_not(None),
            Message.read_at.is_(None),
        )
        .values(read_at=func.now())
    )
    db.commit()
