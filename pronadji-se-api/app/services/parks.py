"""Čitanje i čuvanje parkova za vežbanje."""

from fastapi import HTTPException, status
from sqlalchemy import delete, func, select
from sqlalchemy.orm import Session

from app.models import City, Equipment, Park, ParkEquipment, ParkImage, ParkRating, User
from app.schemas.content import ParkIn, ParkOut


def save_park(db: Session, park: Park, data: ParkIn) -> Park:
    if db.get(City, data.city_id) is None:
        raise HTTPException(status.HTTP_404_NOT_FOUND, "Grad ne postoji.")
    found = db.scalar(
        select(func.count()).select_from(Equipment).where(Equipment.id.in_(data.equipment_ids))
    )
    if found != len(data.equipment_ids):
        raise HTTPException(status.HTTP_404_NOT_FOUND, "Sprava ne postoji.")
    for name, value in data.model_dump(exclude={"equipment_ids", "rating"}).items():
        setattr(park, name, value)
    db.add(park)
    db.flush()
    db.execute(delete(ParkEquipment).where(ParkEquipment.park_id == park.id))
    db.add_all(ParkEquipment(park_id=park.id, equipment_id=i) for i in data.equipment_ids)
    db.commit()
    return park


def to_parks_out(db: Session, parks: list[Park], user: User | None = None) -> list[ParkOut]:
    """user: ko gleda, da bi video i svoju ocenu"""
    ids = [p.id for p in parks]
    city_ids = {p.city_id for p in parks}
    cities = {c.id: c.name for c in db.scalars(select(City).where(City.id.in_(city_ids)))}
    equipment: dict[int, list[str]] = {i: [] for i in ids}
    for park_id, name in db.execute(
        select(ParkEquipment.park_id, Equipment.name)
        .join(Equipment, Equipment.id == ParkEquipment.equipment_id)
        .where(ParkEquipment.park_id.in_(ids))
        .order_by(Equipment.name)
    ):
        equipment[park_id].append(name)
    ratings = {
        park_id: (round(float(average), 1), count)
        for park_id, average, count in db.execute(
            select(ParkRating.park_id, func.avg(ParkRating.rating), func.count())
            .where(ParkRating.park_id.in_(ids))
            .group_by(ParkRating.park_id)
        )
    }
    images: dict[int, list[str]] = {i: [] for i in ids}
    for park_id, url in db.execute(
        select(ParkImage.park_id, ParkImage.image_url)
        .where(ParkImage.park_id.in_(ids))
        .order_by(ParkImage.id)
    ):
        images[park_id].append(url)
    mine = {}
    if user is not None:
        mine = dict(
            db.execute(
                select(ParkRating.park_id, ParkRating.rating).where(
                    ParkRating.park_id.in_(ids), ParkRating.user_id == user.id
                )
            ).all()
        )
    return [
        ParkOut(
            id=p.id,
            city=cities[p.city_id],
            name=p.name,
            address=p.address,
            latitude=p.latitude,
            longitude=p.longitude,
            surface=p.surface,
            has_lighting=p.has_lighting,
            description=p.description,
            equipment=equipment[p.id],
            images=images[p.id],
            submitted_name=p.submitted_name,
            my_rating=mine.get(p.id),
            rating=ratings.get(p.id, (None, 0))[0],
            rating_count=ratings.get(p.id, (None, 0))[1],
            status=p.status,
        )
        for p in parks
    ]
