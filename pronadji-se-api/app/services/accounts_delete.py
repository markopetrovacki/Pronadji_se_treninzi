"""Trajno brisanje naloga."""

from fastapi import HTTPException, status
from sqlalchemy import delete, exists, func, or_, select, update
from sqlalchemy.orm import Session

from app.models import (
    Collaboration,
    CollaborationRequest,
    Exercise,
    Feedback,
    Goal,
    NewsletterSubscriber,
    Notification,
    Park,
    TemplateExercise,
    TrainerProfile,
    User,
    Workout,
    WorkoutExercise,
    WorkoutStatus,
)
from app.services import images
from app.services.notifications import account_deleted, full_name


def delete_account(db: Session, user: User) -> None:
    """Baza sama briše sve što je vezano za nalog. Ovde se rešava ono što bi inače ostalo."""
    if user.is_staff:
        admins = db.scalar(
            select(func.count()).select_from(User).where(User.is_staff, User.is_active)
        )
        if admins <= 1:
            raise HTTPException(
                status.HTTP_409_CONFLICT, "Ti si jedini administrator. Prvo dodaj još jednog."
            )

    trainer_id = user.trainer_profile.id if user.trainer_profile else 0
    others: set[int] = set()
    # Ko još sarađuje sa ovim nalogom, i da li je u toj saradnji trener
    active: dict[int, bool] = {}
    for model in (Collaboration, CollaborationRequest):
        rows = db.execute(
            select(model, TrainerProfile.user_id)
            .join(TrainerProfile, TrainerProfile.id == model.trainer_id)
            .where(or_(model.client_id == user.id, model.trainer_id == trainer_id))
        )
        for item, trainer_user_id in rows:
            other = trainer_user_id if item.client_id == user.id else item.client_id
            others.add(other)
            if isinstance(item, Collaboration) and item.ended_at is None:
                active[other] = item.client_id == user.id

    # Ime obrisane osobe ne ostaje u tuđim obaveštenjima
    db.execute(
        delete(Notification).where(
            Notification.user_id.in_(others),
            Notification.title.endswith(f": {full_name(user)}", autoescape=True),
        )
    )
    for other, is_trainer in active.items():
        account_deleted(db, other, is_trainer)
    db.execute(
        delete(Feedback).where(or_(Feedback.user_id == user.id, Feedback.email == user.email))
    )
    db.execute(delete(NewsletterSubscriber).where(NewsletterSubscriber.email == user.email))

    # Park koji je predložio ostaje na mapi, ali bez njegovog imena
    db.execute(update(Park).where(Park.submitted_by == user.id).values(submitted_name=None))

    # Predlozi trenera koji briše nalog više nemaju ko da važe
    db.execute(
        delete(Workout).where(
            Workout.created_by == user.id, Workout.status == WorkoutStatus.proposed
        )
    )

    avatar = user.profile.avatar_url if user.profile else None
    own_exercises = db.scalars(
        select(Exercise.id).where(Exercise.created_by == user.id, Exercise.is_official.is_(False))
    ).all()
    db.execute(delete(User).where(User.id == user.id))
    # Vežbe koje je neko drugi (npr. klijent) već koristio ostaju u njegovoj istoriji
    db.execute(
        delete(Exercise)
        .where(
            Exercise.id.in_(own_exercises),
            ~exists().where(TemplateExercise.exercise_id == Exercise.id),
            ~exists().where(WorkoutExercise.exercise_id == Exercise.id),
            ~exists().where(Goal.exercise_id == Exercise.id),
        )
        .execution_options(synchronize_session=False)
    )
    db.commit()
    images.remove(avatar)
