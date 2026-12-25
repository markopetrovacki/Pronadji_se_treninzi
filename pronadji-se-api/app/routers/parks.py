"""Parkovi za street workout. Predlog korisnika je javan tek kad ga administrator odobri."""

from typing import Annotated

from fastapi import APIRouter, BackgroundTasks, HTTPException, Query, status
from sqlalchemy import func, select
from sqlalchemy.dialects.postgresql import insert

from app.dependencies import CurrentUser, DbSession, OptionalUser
from app.models import Equipment, Park, ParkEquipment, ParkRating, ReviewStatus
from app.schemas.content import NamedOut, ParkOut, ParkSuggestion, RatingIn
from app.services.emails import tell_admin
from app.services.parks import save_park, to_parks_out

router = APIRouter(tags=["Parkovi"])

MAX_PENDING = 10


def get_approved(db: DbSession, park_id: int) -> Park:
    park = db.get(Park, park_id)
    if park is None or park.status != ReviewStatus.approved:
        raise HTTPException(status.HTTP_404_NOT_FOUND, "Park ne postoji.")
    return park


@router.get("/equipment")
def list_equipment(db: DbSession) -> list[NamedOut]:
    return db.scalars(select(Equipment).order_by(Equipment.name)).all()


@router.get("/parks")
def list_parks(
    user: OptionalUser,
    db: DbSession,
    city_id: int | None = None,
    equipment_id: int | None = None,
    limit: Annotated[int, Query(ge=1, le=100)] = 50,
    offset: Annotated[int, Query(ge=0)] = 0,
) -> list[ParkOut]:
    query = select(Park).where(Park.status == ReviewStatus.approved)
    if city_id is not None:
        query = query.where(Park.city_id == city_id)
    if equipment_id is not None:
        query = query.where(
            Park.id.in_(
                select(ParkEquipment.park_id).where(ParkEquipment.equipment_id == equipment_id)
            )
        )
    parks = db.scalars(query.order_by(Park.name, Park.id).limit(limit).offset(offset)).all()
    return to_parks_out(db, parks, user)


@router.get("/parks/{park_id}")
def get_park(park_id: int, user: OptionalUser, db: DbSession) -> ParkOut:
    return to_parks_out(db, [get_approved(db, park_id)], user)[0]


@router.post("/parks", status_code=status.HTTP_201_CREATED)
def suggest_park(
    data: ParkSuggestion, user: CurrentUser, db: DbSession, tasks: BackgroundTasks
) -> ParkOut:
    waiting = db.scalar(
        select(func.count())
        .select_from(Park)
        .where(Park.submitted_by == user.id, Park.status == ReviewStatus.pending)
    )
    if waiting >= MAX_PENDING:
        raise HTTPException(
            status.HTTP_409_CONFLICT, "Sačekaj da pregledamo parkove koje si već predložio/la."
        )
    park = Park(submitted_by=user.id, status=ReviewStatus.pending)
    save_park(db, park, data)
    if data.rating:
        _rate(db, park.id, user.id, data.rating)
    tasks.add_task(tell_admin, "Novi predlog parka", f"{park.name}\n\nČeka odobrenje u admin delu.")
    return to_parks_out(db, [park], user)[0]


def _rate(db: DbSession, park_id: int, user_id: int, rating: int) -> None:
    """Jedna ocena po korisniku. Nova ocena menja staru."""
    db.execute(
        insert(ParkRating)
        .values(park_id=park_id, user_id=user_id, rating=rating)
        .on_conflict_do_update(index_elements=["park_id", "user_id"], set_={"rating": rating})
    )
    db.commit()


@router.put("/parks/{park_id}/rating")
def rate_park(park_id: int, data: RatingIn, user: CurrentUser, db: DbSession) -> ParkOut:
    park = get_approved(db, park_id)
    _rate(db, park.id, user.id, data.rating)
    return to_parks_out(db, [park], user)[0]
