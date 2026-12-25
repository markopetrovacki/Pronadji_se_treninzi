"""Utisci o trenerima. Javni su tek kada ih administrator odobri."""

from typing import Annotated

from fastapi import APIRouter, HTTPException, Query, status
from sqlalchemy import func, select
from sqlalchemy.dialects.postgresql import insert

from app.dependencies import CurrentUser, DbSession
from app.models import Collaboration, ReviewStatus, TrainerProfile, TrainerReview, User
from app.schemas.extras import (
    OwnReviewOut,
    PastCollaborationOut,
    PublicReviewOut,
    ReviewIn,
)
from app.services.notifications import full_name

router = APIRouter(tags=["Utisci o trenerima"])


def check_own_collaboration(db: DbSession, user: User, collaboration_id: int) -> None:
    collaboration = db.get(Collaboration, collaboration_id)
    if collaboration is None or collaboration.client_id != user.id:
        raise HTTPException(status.HTTP_404_NOT_FOUND, "Saradnja ne postoji.")


@router.get("/collaborations")
def list_collaborations(user: CurrentUser, db: DbSession) -> list[PastCollaborationOut]:
    """Sve korisnikove saradnje, i završene, sa utiskom ako ga je ostavio."""
    rows = db.execute(
        select(Collaboration, User, TrainerReview)
        .join(TrainerProfile, TrainerProfile.id == Collaboration.trainer_id)
        .join(User, User.id == TrainerProfile.user_id)
        .outerjoin(TrainerReview, TrainerReview.collaboration_id == Collaboration.id)
        .where(Collaboration.client_id == user.id)
        .order_by(Collaboration.id.desc())
    )
    return [
        PastCollaborationOut(
            id=collaboration.id,
            trainer_id=collaboration.trainer_id,
            trainer_name=full_name(trainer),
            started_at=collaboration.started_at,
            ended_at=collaboration.ended_at,
            review=OwnReviewOut.model_validate(review) if review else None,
        )
        for collaboration, trainer, review in rows
    ]


@router.put("/collaborations/{collaboration_id}/review")
def save_review(
    collaboration_id: int, data: ReviewIn, user: CurrentUser, db: DbSession
) -> OwnReviewOut:
    """Jedan utisak po saradnji. Izmenjen utisak ponovo čeka odobrenje."""
    check_own_collaboration(db, user, collaboration_id)
    values = data.model_dump() | {"status": ReviewStatus.pending, "created_at": func.now()}
    db.execute(
        insert(TrainerReview)
        .values(collaboration_id=collaboration_id, **values)
        .on_conflict_do_update(index_elements=["collaboration_id"], set_=values)
    )
    db.commit()
    return db.scalars(
        select(TrainerReview).where(TrainerReview.collaboration_id == collaboration_id)
    ).one()


@router.delete(
    "/collaborations/{collaboration_id}/review", status_code=status.HTTP_204_NO_CONTENT
)
def delete_review(collaboration_id: int, user: CurrentUser, db: DbSession) -> None:
    check_own_collaboration(db, user, collaboration_id)
    review = db.scalar(
        select(TrainerReview).where(TrainerReview.collaboration_id == collaboration_id)
    )
    if review is None:
        raise HTTPException(status.HTTP_404_NOT_FOUND, "Utisak ne postoji.")
    db.delete(review)
    db.commit()


@router.get("/trainers/{trainer_id}/reviews")
def public_reviews(
    trainer_id: int,
    db: DbSession,
    limit: Annotated[int, Query(ge=1, le=50)] = 20,
    offset: Annotated[int, Query(ge=0)] = 0,
) -> list[PublicReviewOut]:
    """Prikazuje ime i početno slovo prezimena autora."""
    rows = db.execute(
        select(TrainerReview, User)
        .join(Collaboration, Collaboration.id == TrainerReview.collaboration_id)
        .join(TrainerProfile, TrainerProfile.id == Collaboration.trainer_id)
        .join(User, User.id == Collaboration.client_id)
        .where(
            TrainerProfile.id == trainer_id,
            TrainerProfile.is_published,
            TrainerReview.status == ReviewStatus.approved,
        )
        .order_by(TrainerReview.id.desc())
        .limit(limit)
        .offset(offset)
    )
    return [
        PublicReviewOut(
            author=f"{u.first_name} {u.last_name[:1]}.".strip() if u.last_name else u.first_name,
            rating=review.rating,
            body=review.body,
            created_at=review.created_at,
        )
        for review, u in rows
    ]
