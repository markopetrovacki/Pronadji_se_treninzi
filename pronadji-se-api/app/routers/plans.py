"""Plan i treninzi.

Korisnik i njegov trener koriste isti prozor, pa su i rute iste:
    korisnik   /plans, /week, /workouts...
    trener     /trainer/clients/{collaboration_id}/plans, /week, /workouts...
Upis urađenog postoji samo na strani korisnika.
"""

from typing import Annotated

from fastapi import APIRouter, Depends, Query, status
from sqlalchemy import select

from app.dependencies import CurrentUser, DbSession
from app.models import Plan, PlanChange, User, WorkoutStatus, WorkoutType
from app.routers.trainer_clients import ActiveClient
from app.schemas.plans import (
    PlanChangeOut,
    PlanCreate,
    PlanDate,
    PlanOut,
    PlanUpdate,
    PreviousExercise,
    RunningPlanCreate,
    SetDone,
    WeekOut,
    WorkoutCard,
    WorkoutContent,
    WorkoutCreate,
    WorkoutFinish,
    WorkoutHistory,
    WorkoutMove,
    WorkoutOut,
    WorkoutStats,
    WorkoutTotals,
)
from app.services import plans as service
from app.services import workout_stats
from app.services.plans import PlanAccess, to_workout_out
from app.services.running_plan import create_running_plan

router = APIRouter(tags=["Moj plan"])
trainer_router = APIRouter(prefix="/trainer/clients/{collaboration_id}", tags=["Plan klijenta"])


def own_access(user: CurrentUser) -> PlanAccess:
    return PlanAccess(owner=user, actor=user)


def trainer_access(collaboration: ActiveClient, user: CurrentUser, db: DbSession) -> PlanAccess:
    """ActiveClient propušta samo trenera iz saradnje koja još traje."""
    return PlanAccess(owner=db.get_one(User, collaboration.client_id), actor=user)


OwnAccess = Annotated[PlanAccess, Depends(own_access)]


def add_shared_routes(router: APIRouter, get_access) -> None:
    """Rute koje su iste za korisnika i trenera. Razlikuje se samo provera pristupa."""
    Access = Annotated[PlanAccess, Depends(get_access)]

    @router.get("/plans")
    def list_plans(access: Access, db: DbSession) -> list[PlanOut]:
        return db.scalars(
            select(Plan)
            .where(Plan.user_id == access.owner.id)
            .order_by(Plan.starts_on.desc(), Plan.id.desc())
        ).all()

    @router.post("/plans", status_code=status.HTTP_201_CREATED)
    def create_plan(data: PlanCreate, access: Access, db: DbSession) -> PlanOut:
        return service.create_plan(db, access, data)

    @router.patch("/plans/{plan_id}")
    def update_plan(plan_id: int, data: PlanUpdate, access: Access, db: DbSession) -> PlanOut:
        return service.update_plan(db, access, plan_id, data)

    @router.get("/plans/{plan_id}/changes")
    def list_changes(
        plan_id: int,
        access: Access,
        db: DbSession,
        limit: Annotated[int, Query(ge=1, le=100)] = 30,
        offset: Annotated[int, Query(ge=0)] = 0,
    ) -> list[PlanChangeOut]:
        """Ko je i kada menjao plan, najnovije prvo."""
        plan = service.get_plan(db, access, plan_id)
        rows = db.execute(
            select(PlanChange, User)
            .outerjoin(User, User.id == PlanChange.changed_by)
            .where(PlanChange.plan_id == plan.id)
            .order_by(PlanChange.id.desc())
            .limit(limit)
            .offset(offset)
        )
        return [
            PlanChangeOut(
                id=change.id,
                action=change.action,
                details=change.details,
                workout_id=change.workout_id,
                changed_by=f"{author.first_name} {author.last_name}".strip() if author else None,
                by_owner=change.changed_by == access.owner.id,
                created_at=change.created_at,
            )
            for change, author in rows
        ]

    @router.get("/week")
    def get_week(access: Access, db: DbSession, day: PlanDate | None = None) -> WeekOut:
        """Sedmica u kojoj je izabrani dan. Bez datuma vraća tekuću."""
        return service.get_week(db, access, day or service.today())

    @router.get("/workouts")
    def list_workouts(
        first: PlanDate,
        last: PlanDate,
        access: Access,
        db: DbSession,
        proposed: Annotated[bool, Query(description="i predlozi koji čekaju odobrenje")] = False,
    ) -> list[WorkoutCard]:
        """Svi treninzi u periodu, na primer za jedan mesec."""
        return service.list_workouts(db, access, first, last, proposed)

    @router.post("/workouts", status_code=status.HTTP_201_CREATED)
    def create_workout(data: WorkoutCreate, access: Access, db: DbSession) -> WorkoutOut:
        return to_workout_out(service.create_workout(db, access, data))

    @router.get("/workouts/{workout_id}")
    def get_workout(workout_id: int, access: Access, db: DbSession) -> WorkoutOut:
        return to_workout_out(service.get_workout(db, access, workout_id))

    @router.put("/workouts/{workout_id}")
    def replace_workout(
        workout_id: int, data: WorkoutContent, access: Access, db: DbSession
    ) -> WorkoutOut:
        return to_workout_out(service.replace_workout(db, access, workout_id, data))

    @router.post("/workouts/{workout_id}/move")
    def move_workout(
        workout_id: int, data: WorkoutMove, access: Access, db: DbSession
    ) -> WorkoutOut:
        return to_workout_out(service.move_workout(db, access, workout_id, data))

    @router.delete("/workouts/{workout_id}", status_code=status.HTTP_204_NO_CONTENT)
    def delete_workout(workout_id: int, access: Access, db: DbSession) -> None:
        service.delete_workout(db, access, workout_id)


add_shared_routes(router, own_access)
add_shared_routes(trainer_router, trainer_access)


# ---------- SAMO KORISNIK ----------


@router.get("/workout-totals")
def get_totals(access: OwnAccess, db: DbSession) -> WorkoutTotals:
    return service.get_totals(db, access)


@router.get("/workout-history")
def get_history(
    access: OwnAccess,
    db: DbSession,
    first: PlanDate | None = None,
    last: PlanDate | None = None,
    type: WorkoutType | None = None,
    status: WorkoutStatus | None = None,
    limit: Annotated[int, Query(ge=1, le=1000)] = 10,
) -> WorkoutHistory:
    """Prošli treninzi, najnoviji prvo."""
    return workout_stats.get_history(db, access.owner.id, first, last, type, status, limit)


@router.get("/workout-stats")
def get_stats(
    access: OwnAccess, db: DbSession, weeks: Annotated[int, Query(ge=1, le=53)] = 8
) -> WorkoutStats:
    """Statistika za poslednjih `weeks` nedelja, računajući i tekuću."""
    return workout_stats.get_stats(db, access.owner.id, weeks)


@router.post("/plans/running", status_code=status.HTTP_201_CREATED)
def start_running_plan(data: RunningPlanCreate, access: OwnAccess, db: DbSession) -> PlanOut:
    """Pravi aktivan plan „Od kauča do 5 km“ i svih 24 treninga."""
    return create_running_plan(db, access, data)


@router.delete("/plans/{plan_id}", status_code=status.HTTP_204_NO_CONTENT)
def delete_plan(plan_id: int, access: OwnAccess, db: DbSession) -> None:
    """Nezapočeti treninzi se brišu, a urađeni ostaju."""
    service.delete_plan(db, access, plan_id)


@router.post("/workouts/{workout_id}/accept", status_code=status.HTTP_204_NO_CONTENT)
def accept_workout(workout_id: int, access: OwnAccess, db: DbSession) -> None:
    """Prihvata trening koji je predložio trener, zajedno sa terminom ako je vezan za njega."""
    service.answer_proposal(db, access, workout_id, accept=True)


@router.post("/workouts/{workout_id}/reject", status_code=status.HTTP_204_NO_CONTENT)
def reject_workout(workout_id: int, access: OwnAccess, db: DbSession) -> None:
    service.answer_proposal(db, access, workout_id, accept=False)


@router.post("/workouts/{workout_id}/start")
def start_workout(workout_id: int, access: OwnAccess, db: DbSession) -> WorkoutOut:
    return to_workout_out(service.start_workout(db, access, workout_id))


@router.put("/workouts/{workout_id}/sets/{set_id}")
def save_set(
    workout_id: int, set_id: int, data: SetDone, access: OwnAccess, db: DbSession
) -> WorkoutOut:
    return to_workout_out(service.save_set(db, access, workout_id, set_id, data))


@router.delete("/workouts/{workout_id}/sets/{set_id}")
def clear_set(workout_id: int, set_id: int, access: OwnAccess, db: DbSession) -> WorkoutOut:
    """Briše upis urađenog. Planirana serija ostaje, a dodatna nestaje."""
    return to_workout_out(service.save_set(db, access, workout_id, set_id, None))


@router.post(
    "/workouts/{workout_id}/exercises/{item_id}/sets", status_code=status.HTTP_201_CREATED
)
def add_set(
    workout_id: int, item_id: int, data: SetDone, access: OwnAccess, db: DbSession
) -> WorkoutOut:
    """Serija preko plana."""
    return to_workout_out(service.add_set(db, access, workout_id, item_id, data))


@router.get("/workouts/{workout_id}/previous")
def get_previous(workout_id: int, access: OwnAccess, db: DbSession) -> list[PreviousExercise]:
    return service.get_previous(db, access, workout_id)


@router.post("/workouts/{workout_id}/finish")
def finish_workout(
    workout_id: int, data: WorkoutFinish, access: OwnAccess, db: DbSession
) -> WorkoutOut:
    return to_workout_out(service.finish_workout(db, access, workout_id, data))
