"""Gotovi planovi sajta."""

from datetime import timedelta

from sqlalchemy import select
from sqlalchemy.orm import Session

from app.models import (
    Plan,
    PlanStatus,
    SuggestedPlan,
    SuggestedPlanDay,
    Workout,
    WorkoutStatus,
    WorkoutTemplate,
)
from app.schemas.extras import (
    SuggestedDayOut,
    SuggestedPlanCard,
    SuggestedPlanOut,
    SuggestedPlanUse,
)
from app.services.plans import (
    PlanAccess,
    check_plan,
    from_template,
    lock_owner,
    log_change,
)


def to_suggested_out(db: Session, suggested: SuggestedPlan) -> SuggestedPlanOut:
    rows = db.execute(
        select(SuggestedPlanDay.weekday, WorkoutTemplate.id, WorkoutTemplate.name)
        .join(WorkoutTemplate, WorkoutTemplate.id == SuggestedPlanDay.template_id)
        .where(SuggestedPlanDay.suggested_plan_id == suggested.id)
        .order_by(SuggestedPlanDay.weekday)
    )
    days = [SuggestedDayOut(weekday=w, template_id=i, template_name=n) for w, i, n in rows]
    return SuggestedPlanOut(
        **SuggestedPlanCard.model_validate(suggested).model_dump(), days=days
    )


def use_suggested_plan(
    db: Session, access: PlanAccess, suggested: SuggestedPlan, data: SuggestedPlanUse
) -> Plan:
    """Pravi aktivan plan i sve treninge za izabrani broj sedmica."""
    lock_owner(db, access)
    ends_on = data.starts_on + timedelta(days=data.weeks * 7 - 1)
    plan = Plan(
        user_id=access.owner.id,
        created_by=access.actor.id,
        suggested_plan_id=suggested.id,
        name=suggested.name,
        goal=suggested.goal,
        starts_on=data.starts_on,
        ends_on=ends_on,
        status=PlanStatus.active,
    )
    check_plan(db, plan)
    db.add(plan)
    db.flush()

    days = db.scalars(
        select(SuggestedPlanDay).where(SuggestedPlanDay.suggested_plan_id == suggested.id)
    ).all()
    templates = {day.weekday: day.template_id for day in days}
    for offset in range(data.weeks * 7):
        day = data.starts_on + timedelta(days=offset)
        if day.isoweekday() in templates:
            db.add(
                Workout(
                    user_id=access.owner.id,
                    plan_id=plan.id,
                    scheduled_on=day,
                    status=WorkoutStatus.planned,
                    **from_template(db, access, templates[day.isoweekday()]),
                )
            )
    log_change(db, access, plan.id, "plan_napravljen", {"name": plan.name})
    db.commit()
    return plan
