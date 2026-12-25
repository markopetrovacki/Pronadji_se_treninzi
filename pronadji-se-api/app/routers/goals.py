"""Ciljevi korisnika."""

from fastapi import APIRouter, HTTPException, status

from app.dependencies import CurrentUser, DbSession
from app.models import Goal, User
from app.routers.trainer_clients import ActiveClient
from app.schemas.extras import GoalCreate, GoalOut, GoalUpdate
from app.services import goals as service
from app.services.sharing import visible_scopes

router = APIRouter(tags=["Ciljevi"])


def get_own_goal(db: DbSession, user: User, goal_id: int) -> Goal:
    goal = db.get(Goal, goal_id)
    if goal is None or goal.user_id != user.id:
        raise HTTPException(status.HTTP_404_NOT_FOUND, "Cilj ne postoji.")
    return goal


@router.get("/goals")
def list_goals(user: CurrentUser, db: DbSession) -> list[GoalOut]:
    return service.list_goals(db, user.id)


@router.post("/goals", status_code=status.HTTP_201_CREATED)
def create_goal(data: GoalCreate, user: CurrentUser, db: DbSession) -> GoalOut:
    return service.to_goal_out(db, service.create_goal(db, user, data))


@router.patch("/goals/{goal_id}")
def update_goal(goal_id: int, data: GoalUpdate, user: CurrentUser, db: DbSession) -> GoalOut:
    goal = service.update_goal(db, get_own_goal(db, user, goal_id), data)
    return service.to_goal_out(db, goal)


@router.delete("/goals/{goal_id}", status_code=status.HTTP_204_NO_CONTENT)
def delete_goal(goal_id: int, user: CurrentUser, db: DbSession) -> None:
    db.delete(get_own_goal(db, user, goal_id))
    db.commit()


@router.get("/trainer/clients/{collaboration_id}/goals")
def list_client_goals(collaboration: ActiveClient, db: DbSession) -> list[GoalOut]:
    scopes = visible_scopes(db, collaboration)
    return service.list_goals(db, collaboration.client_id, scopes)
