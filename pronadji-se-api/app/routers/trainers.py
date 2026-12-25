"""Javne stranice trenera i uređivanje sopstvenog trenerskog profila."""

import enum
from datetime import date
from typing import Annotated

from fastapi import APIRouter, HTTPException, Query, status
from sqlalchemy import delete, func, select
from sqlalchemy.exc import IntegrityError

from app.dependencies import CurrentTrainer, CurrentUser, DbSession
from app.models import (
    City,
    Collaboration,
    ReviewStatus,
    Specialty,
    TrainerAvailability,
    TrainerCertificate,
    TrainerProfile,
    TrainerReview,
    TrainerSpecialty,
    TrainerWorkingHours,
    User,
)
from app.schemas.trainers import (
    CertificateIn,
    OwnCertificateOut,
    OwnTrainerOut,
    SpecialtyOut,
    TrainerList,
    TrainerPage,
    TrainersSummary,
    TrainerUpdate,
    WorkingHours,
)
from app.services.search import has_word
from app.services.trainers import build_cards, build_own_page, build_page, site_kg_lost

public = APIRouter(tags=["Treneri"])
own = APIRouter(prefix="/trainer/profile", tags=["Moj trenerski profil"])


@public.get("/specialties")
def list_specialties(db: DbSession) -> list[SpecialtyOut]:
    return db.scalars(select(Specialty).order_by(Specialty.name)).all()


class TrainerSort(str, enum.Enum):
    random = "random"
    experience = "experience"
    rating = "rating"
    name = "name"


def _order(sort: TrainerSort, seed: int):
    by_name = (User.first_name, User.last_name, TrainerProfile.id)
    if sort == TrainerSort.random:
        # Isti seed daje isti redosled, pa se treneri ne ponavljaju na sledećoj strani
        return (func.md5(func.concat(TrainerProfile.id, ":", seed)), TrainerProfile.id)
    if sort == TrainerSort.experience:
        return (TrainerProfile.training_since.nulls_last(), *by_name)
    if sort == TrainerSort.rating:
        average = (
            select(func.avg(TrainerReview.rating))
            .join(Collaboration, Collaboration.id == TrainerReview.collaboration_id)
            .where(
                Collaboration.trainer_id == TrainerProfile.id,
                TrainerReview.status == ReviewStatus.approved,
            )
            .scalar_subquery()
        )
        return (average.desc().nulls_last(), *by_name)
    return by_name


@public.get("/trainers")
def list_trainers(
    db: DbSession,
    search: Annotated[str | None, Query(max_length=80)] = None,
    city_id: int | None = None,
    specialty_id: int | None = None,
    online: bool | None = None,
    accepts_clients: bool = False,
    min_years: Annotated[int | None, Query(ge=0, le=60)] = None,
    sort: TrainerSort = TrainerSort.random,
    seed: Annotated[int, Query(ge=0, le=2**31 - 1)] = 0,
    limit: Annotated[int, Query(ge=1, le=50)] = 20,
    offset: Annotated[int, Query(ge=0)] = 0,
) -> TrainerList:
    query = (
        select(TrainerProfile)
        .join(User, User.id == TrainerProfile.user_id)
        .where(TrainerProfile.is_published, User.is_active)
    )
    if search and search.strip():
        query = query.outerjoin(City, City.id == TrainerProfile.city_id)
        for word in search.split():
            query = query.where(has_word(word, User.first_name, User.last_name, City.name))
    if city_id is not None:
        query = query.where(TrainerProfile.city_id == city_id)
    if specialty_id is not None:
        query = query.where(
            TrainerProfile.id.in_(
                select(TrainerSpecialty.trainer_id).where(
                    TrainerSpecialty.specialty_id == specialty_id
                )
            )
        )
    if online is not None:
        query = query.where(
            TrainerProfile.works_online if online else TrainerProfile.works_in_person
        )
    if accepts_clients:
        query = query.where(TrainerProfile.availability != TrainerAvailability.full)
    if min_years is not None:
        query = query.where(TrainerProfile.training_since <= date.today().year - min_years)
    total = db.scalar(select(func.count()).select_from(query.subquery()))
    page = db.scalars(query.order_by(*_order(sort, seed)).limit(limit).offset(offset)).all()
    return TrainerList(total=total, items=build_cards(db, page))


@public.get("/trainers/summary")
def get_summary(db: DbSession) -> TrainersSummary:
    trainers, cities = db.execute(
        select(func.count(), func.count(TrainerProfile.city_id.distinct()))
        .select_from(TrainerProfile)
        .join(User, User.id == TrainerProfile.user_id)
        .where(TrainerProfile.is_published, User.is_active)
    ).one()
    return TrainersSummary(trainers=trainers, cities=cities, total_kg_lost=site_kg_lost(db))


@public.get("/trainers/{trainer_id}")
def get_trainer(trainer_id: int, db: DbSession) -> TrainerPage:
    trainer = db.scalar(
        select(TrainerProfile)
        .join(User, User.id == TrainerProfile.user_id)
        .where(TrainerProfile.id == trainer_id, TrainerProfile.is_published, User.is_active)
    )
    if trainer is None:
        raise HTTPException(status.HTTP_404_NOT_FOUND, "Trener ne postoji.")
    return build_page(db, trainer)


@own.post("", status_code=status.HTTP_201_CREATED)
def become_trainer(user: CurrentUser, db: DbSession) -> OwnTrainerOut:
    """Otvara prazan trenerski profil. Nije javan dok se ne popuni i objavi."""
    trainer = TrainerProfile(user_id=user.id)
    db.add(trainer)
    try:
        db.commit()
    except IntegrityError:
        db.rollback()
        raise HTTPException(status.HTTP_409_CONFLICT, "Već imaš trenerski profil.")
    return build_own_page(db, trainer)


@own.get("")
def get_own_profile(trainer: CurrentTrainer, db: DbSession) -> OwnTrainerOut:
    return build_own_page(db, trainer)


@own.patch("")
def update_own_profile(
    data: TrainerUpdate, trainer: CurrentTrainer, db: DbSession
) -> OwnTrainerOut:
    changes = data.model_dump(exclude_unset=True)
    specialty_ids = changes.pop("specialty_ids", None)

    if changes.get("city_id") is not None and db.get(City, changes["city_id"]) is None:
        raise HTTPException(status.HTTP_404_NOT_FOUND, "Grad ne postoji.")
    for name, value in changes.items():
        setattr(trainer, name, value)
    if trainer.is_published:
        if not trainer.headline or not trainer.bio:
            raise HTTPException(
                status.HTTP_409_CONFLICT, "Za javni profil popuni kratak opis i biografiju."
            )
        if not (trainer.works_in_person or trainer.works_online):
            raise HTTPException(status.HTTP_409_CONFLICT, "Izaberi da li radiš uživo ili online.")

    if specialty_ids is not None:
        found = db.scalar(
            select(func.count()).select_from(Specialty).where(Specialty.id.in_(specialty_ids))
        )
        if found != len(specialty_ids):
            raise HTTPException(status.HTTP_404_NOT_FOUND, "Specijalnost ne postoji.")
        db.execute(delete(TrainerSpecialty).where(TrainerSpecialty.trainer_id == trainer.id))
        db.add_all(TrainerSpecialty(trainer_id=trainer.id, specialty_id=i) for i in specialty_ids)
    db.commit()
    return build_own_page(db, trainer)


@own.put("/working-hours")
def set_working_hours(
    hours: list[WorkingHours], trainer: CurrentTrainer, db: DbSession
) -> OwnTrainerOut:
    """Zamenjuje celo radno vreme poslatom listom."""
    if len(hours) > 21:
        raise HTTPException(status.HTTP_422_UNPROCESSABLE_CONTENT, "Previše termina.")
    ordered = sorted(hours, key=lambda h: (h.weekday, h.starts_at))
    for first, second in zip(ordered, ordered[1:]):
        if first.weekday == second.weekday and second.starts_at < first.ends_at:
            raise HTTPException(
                status.HTTP_422_UNPROCESSABLE_CONTENT, "Termini u istom danu se preklapaju."
            )
    db.execute(delete(TrainerWorkingHours).where(TrainerWorkingHours.trainer_id == trainer.id))
    db.add_all(TrainerWorkingHours(trainer_id=trainer.id, **h.model_dump()) for h in ordered)
    db.commit()
    return build_own_page(db, trainer)


@own.post("/certificates", status_code=status.HTTP_201_CREATED)
def add_certificate(
    data: CertificateIn, trainer: CurrentTrainer, db: DbSession
) -> OwnCertificateOut:
    """Sertifikat čeka proveru i nije javan dok ga administrator ne odobri."""
    certificate = TrainerCertificate(trainer_id=trainer.id, **data.model_dump())
    db.add(certificate)
    db.commit()
    return certificate


@own.delete("/certificates/{certificate_id}", status_code=status.HTTP_204_NO_CONTENT)
def delete_certificate(certificate_id: int, trainer: CurrentTrainer, db: DbSession) -> None:
    certificate = db.get(TrainerCertificate, certificate_id)
    if certificate is None or certificate.trainer_id != trainer.id:
        raise HTTPException(status.HTTP_404_NOT_FOUND, "Sertifikat ne postoji.")
    db.delete(certificate)
    db.commit()
