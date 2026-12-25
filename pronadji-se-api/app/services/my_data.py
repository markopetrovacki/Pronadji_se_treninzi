"""Svi podaci koje sajt čuva o jednom korisniku, za preuzimanje iz podešavanja."""

from sqlalchemy import inspect, or_, select
from sqlalchemy.orm import Session, selectinload

from app.models import (
    Appointment,
    BodyMeasurement,
    Collaboration,
    CollaborationRequest,
    Consent,
    Conversation,
    Goal,
    Message,
    NotificationSettings,
    Park,
    ParkRating,
    Plan,
    Post,
    SavedPost,
    TemplateExercise,
    TrainerCertificate,
    TrainerNote,
    TrainerProfile,
    TrainerReview,
    TrainerWorkingHours,
    User,
    Workout,
    WorkoutExercise,
    WorkoutTemplate,
)


def _row(item, *hidden: str) -> dict:
    """Sve kolone osim onih koje služe samo bazi: ključeva i veza sa drugim tabelama."""
    names = [column.key for column in inspect(item).mapper.column_attrs]
    return {
        name: getattr(item, name)
        for name in names
        if name != "id" and not name.endswith("_id") and name not in hidden
    }


def _rows(db: Session, model, *conditions) -> list[dict]:
    hidden = ("entered_by", "updated_by", "created_by", "ended_by")
    key = inspect(model).primary_key[0]
    return [_row(item, *hidden) for item in db.scalars(select(model).where(*conditions).order_by(key))]


def _exercises(items) -> list[dict]:
    return [
        _row(item) | {"exercise": item.exercise.name, "sets": [_row(s) for s in item.sets]}
        for item in items
    ]


def collect(db: Session, user: User) -> dict:
    workouts = db.scalars(
        select(Workout)
        .where(Workout.user_id == user.id)
        .options(
            selectinload(Workout.exercises).selectinload(WorkoutExercise.sets),
            selectinload(Workout.exercises).joinedload(WorkoutExercise.exercise),
        )
        .order_by(Workout.scheduled_on, Workout.id)
    )
    templates = db.scalars(
        select(WorkoutTemplate)
        .where(WorkoutTemplate.owner_id == user.id)
        .options(
            selectinload(WorkoutTemplate.exercises).selectinload(TemplateExercise.sets),
            selectinload(WorkoutTemplate.exercises).joinedload(TemplateExercise.exercise),
        )
        .order_by(WorkoutTemplate.id)
    )
    own = select(Collaboration.id).where(Collaboration.client_id == user.id)
    result = {
        "account": _row(user, "password_hash", "session_version"),
        "profile": _row(user.profile),
        "notification_settings": _rows(
            db, NotificationSettings, NotificationSettings.user_id == user.id
        ),
        "consents": _rows(db, Consent, Consent.user_id == user.id),
        "measurements": _rows(db, BodyMeasurement, BodyMeasurement.user_id == user.id),
        "goals": _rows(db, Goal, Goal.user_id == user.id),
        "plans": _rows(db, Plan, Plan.user_id == user.id),
        "workouts": [_row(w) | {"exercises": _exercises(w.exercises)} for w in workouts],
        "templates": [_row(t) | {"exercises": _exercises(t.exercises)} for t in templates],
        "trainer_requests": _rows(db, CollaborationRequest, CollaborationRequest.client_id == user.id),
        "appointments": _rows(db, Appointment, Appointment.collaboration_id.in_(own)),
        "reviews": _rows(db, TrainerReview, TrainerReview.collaboration_id.in_(own)),
        "conversations": _conversations(db, user),
        "saved_posts": db.scalars(
            select(Post.title)
            .join(SavedPost, SavedPost.post_id == Post.id)
            .where(SavedPost.user_id == user.id)
            .order_by(SavedPost.created_at)
        ).all(),
        "suggested_parks": _rows(db, Park, Park.submitted_by == user.id),
        "park_ratings": [
            {"park": name, "rating": rating}
            for name, rating in db.execute(
                select(Park.name, ParkRating.rating)
                .join(Park, Park.id == ParkRating.park_id)
                .where(ParkRating.user_id == user.id)
            )
        ],
    }
    if trainer := user.trainer_profile:
        clients = select(Collaboration.id).where(Collaboration.trainer_id == trainer.id)
        result["trainer"] = {
            "profile": _row(trainer),
            "certificates": _rows(db, TrainerCertificate, TrainerCertificate.trainer_id == trainer.id),
            "working_hours": _rows(
                db, TrainerWorkingHours, TrainerWorkingHours.trainer_id == trainer.id
            ),
            "notes": _rows(db, TrainerNote, TrainerNote.collaboration_id.in_(clients)),
        }
    return result


def _conversations(db: Session, user: User) -> list[list[dict]]:
    """Od svakog razgovora: ko je pisao (ja ili druga strana), šta i kada."""
    ids = db.scalars(
        select(Conversation.id)
        .outerjoin(TrainerProfile, TrainerProfile.id == Conversation.trainer_id)
        .where(or_(Conversation.client_id == user.id, TrainerProfile.user_id == user.id))
        .order_by(Conversation.id)
    ).all()
    chats: dict[int, list[dict]] = {conversation_id: [] for conversation_id in ids}
    for message in db.scalars(
        select(Message).where(Message.conversation_id.in_(ids)).order_by(Message.id)
    ):
        chats[message.conversation_id].append(
            {"mine": message.sender_id == user.id}
            | {"body": message.body, "created_at": message.created_at}
        )
    return list(chats.values())
