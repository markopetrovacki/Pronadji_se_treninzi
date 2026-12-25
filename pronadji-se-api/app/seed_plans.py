"""Primeri gotovih planova. Pokreni sa: python -m app.seed_plans

Planovi su neobjavljeni dok ih administrator ne pregleda i objavi.
"""

from sqlalchemy import select

from app.database import SessionLocal
from app.models import SuggestedPlan, SuggestedPlanDay, WorkoutTemplate

# naziv, cilj, nivo, mesto, šablon, dani (1 = ponedeljak)
PLANS = [
    ("Prvi koraci kod kuće", "general_health", "beginner", "home", "Celo telo kod kuće", (1, 3, 5)),
    ("Prvi koraci u teretani", "strength", "beginner", "gym", "Celo telo u teretani", (1, 3, 5)),
]


def main() -> None:
    with SessionLocal() as db:
        for name, goal, experience, place, template_name, weekdays in PLANS:
            if db.scalar(select(SuggestedPlan.id).where(SuggestedPlan.name == name)):
                continue
            template_id = db.scalar(
                select(WorkoutTemplate.id).where(
                    WorkoutTemplate.name == template_name, WorkoutTemplate.owner_id.is_(None)
                )
            )
            if template_id is None:
                raise SystemExit("Prvo pokreni: python -m app.seed_exercises")
            plan = SuggestedPlan(
                name=name,
                goal=goal,
                experience=experience,
                place=place,
                days_per_week=len(weekdays),
            )
            db.add(plan)
            db.flush()
            for weekday in weekdays:
                db.add(
                    SuggestedPlanDay(
                        suggested_plan_id=plan.id, weekday=weekday, template_id=template_id
                    )
                )
        db.commit()
    print("Gotovi planovi su upisani.")


if __name__ == "__main__":
    main()
