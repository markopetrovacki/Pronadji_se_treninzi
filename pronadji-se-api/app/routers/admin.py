"""Admin deo: odobravanje utisaka i diploma, objavljivanje gotovih planova."""

from typing import Annotated

from fastapi import APIRouter, Depends, HTTPException, Query, status
from sqlalchemy import func, select
from sqlalchemy.orm import aliased

from app.dependencies import CurrentUser, DbSession, get_current_admin
from app.models import (
    Collaboration,
    ReviewStatus,
    SuggestedPlan,
    TrainerCertificate,
    TrainerProfile,
    TrainerReview,
    User,
)
from app.schemas.extras import (
    AdminCertificateOut,
    AdminReviewOut,
    Decision,
    Publish,
    SuggestedPlanOut,
)
from app.services import notifications
from app.services.notifications import full_name
from app.services.suggested_plans import to_suggested_out

# Provera važi za sve rute u ovom fajlu
router = APIRouter(prefix="/admin", tags=["Admin"], dependencies=[Depends(get_current_admin)])

StatusFilter = Annotated[ReviewStatus, Query(alias="status")]


@router.get("/reviews")
def list_reviews(
    db: DbSession, review_status: StatusFilter = ReviewStatus.pending
) -> list[AdminReviewOut]:
    trainer, client = aliased(User), aliased(User)
    rows = db.execute(
        select(TrainerReview, trainer, client)
        .join(Collaboration, Collaboration.id == TrainerReview.collaboration_id)
        .join(TrainerProfile, TrainerProfile.id == Collaboration.trainer_id)
        .join(trainer, trainer.id == TrainerProfile.user_id)
        .join(client, client.id == Collaboration.client_id)
        .where(TrainerReview.status == review_status)
        .order_by(TrainerReview.created_at, TrainerReview.id)
        .limit(100)
    )
    return [
        AdminReviewOut(
            id=review.id,
            trainer_name=full_name(t),
            client_name=full_name(c),
            rating=review.rating,
            body=review.body,
            status=review.status,
            created_at=review.created_at,
        )
        for review, t, c in rows
    ]


@router.post("/reviews/{review_id}/decision", status_code=status.HTTP_204_NO_CONTENT)
def decide_review(review_id: int, data: Decision, db: DbSession) -> None:
    review = db.get(TrainerReview, review_id, with_for_update=True)
    if review is None:
        raise HTTPException(status.HTTP_404_NOT_FOUND, "Utisak ne postoji.")
    new_status = ReviewStatus.approved if data.approve else ReviewStatus.rejected
    if data.approve and review.status != new_status:
        trainer_id = db.get_one(Collaboration, review.collaboration_id).trainer_id
        notifications.review_published(db, trainer_id)
    review.status = new_status
    db.commit()


@router.get("/certificates")
def list_certificates(
    db: DbSession, certificate_status: StatusFilter = ReviewStatus.pending
) -> list[AdminCertificateOut]:
    rows = db.execute(
        select(TrainerCertificate, User)
        .join(TrainerProfile, TrainerProfile.id == TrainerCertificate.trainer_id)
        .join(User, User.id == TrainerProfile.user_id)
        .where(TrainerCertificate.status == certificate_status)
        .order_by(TrainerCertificate.id)
        .limit(100)
    )
    return [
        AdminCertificateOut(
            id=c.id,
            trainer_name=full_name(user),
            title=c.title,
            issuer=c.issuer,
            year=c.year,
            status=c.status,
        )
        for c, user in rows
    ]


@router.post("/certificates/{certificate_id}/decision", status_code=status.HTTP_204_NO_CONTENT)
def decide_certificate(
    certificate_id: int, data: Decision, admin: CurrentUser, db: DbSession
) -> None:
    certificate = db.get(TrainerCertificate, certificate_id)
    if certificate is None:
        raise HTTPException(status.HTTP_404_NOT_FOUND, "Sertifikat ne postoji.")
    certificate.status = ReviewStatus.approved if data.approve else ReviewStatus.rejected
    certificate.reviewed_by = admin.id
    certificate.reviewed_at = func.now()
    db.commit()


@router.get("/suggested-plans")
def list_all_suggested(db: DbSession) -> list[SuggestedPlanOut]:
    """I neobjavljeni planovi, da mogu da se pregledaju."""
    plans = db.scalars(select(SuggestedPlan).order_by(SuggestedPlan.id)).all()
    return [to_suggested_out(db, plan) for plan in plans]


@router.patch("/suggested-plans/{plan_id}")
def publish_suggested(plan_id: int, data: Publish, db: DbSession) -> SuggestedPlanOut:
    plan = db.get(SuggestedPlan, plan_id)
    if plan is None:
        raise HTTPException(status.HTTP_404_NOT_FOUND, "Gotov plan ne postoji.")
    plan.is_published = data.is_published
    db.commit()
    return to_suggested_out(db, plan)
