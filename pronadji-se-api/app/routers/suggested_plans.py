"""Gotovi planovi za nove korisnike."""

from fastapi import APIRouter, HTTPException, status
from sqlalchemy import select

from app.dependencies import CurrentUser, DbSession
from app.models import ExperienceLevel, GoalType, SuggestedPlan, TrainingPlace
from app.schemas.extras import SuggestedPlanCard, SuggestedPlanOut, SuggestedPlanUse
from app.schemas.plans import PlanOut
from app.services.plans import PlanAccess
from app.services.suggested_plans import to_suggested_out, use_suggested_plan

router = APIRouter(prefix="/suggested-plans", tags=["Gotovi planovi"])


def get_published(db: DbSession, plan_id: int) -> SuggestedPlan:
    plan = db.get(SuggestedPlan, plan_id)
    if plan is None or not plan.is_published:
        raise HTTPException(status.HTTP_404_NOT_FOUND, "Gotov plan ne postoji.")
    return plan


@router.get("")
def list_suggested(
    db: DbSession,
    goal: GoalType | None = None,
    experience: ExperienceLevel | None = None,
    place: TrainingPlace | None = None,
) -> list[SuggestedPlanCard]:
    query = select(SuggestedPlan).where(SuggestedPlan.is_published)
    if goal:
        query = query.where(SuggestedPlan.goal == goal)
    if experience:
        query = query.where(SuggestedPlan.experience == experience)
    if place:
        query = query.where(SuggestedPlan.place == place)
    return db.scalars(query.order_by(SuggestedPlan.days_per_week, SuggestedPlan.name)).all()


@router.get("/{plan_id}")
def get_suggested(plan_id: int, db: DbSession) -> SuggestedPlanOut:
    return to_suggested_out(db, get_published(db, plan_id))


@router.post("/{plan_id}/use", status_code=status.HTTP_201_CREATED)
def use_plan(
    plan_id: int, data: SuggestedPlanUse, user: CurrentUser, db: DbSession
) -> PlanOut:
    access = PlanAccess(owner=user, actor=user)
    return use_suggested_plan(db, access, get_published(db, plan_id), data)
