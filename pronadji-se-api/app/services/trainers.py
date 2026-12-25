"""Čitanje trenerskih profila."""

from sqlalchemy import func, select
from sqlalchemy.orm import Session, joinedload

from app.models import (
    BodyMeasurement,
    City,
    Collaboration,
    ConsentType,
    ReviewStatus,
    Specialty,
    TrainerCertificate,
    TrainerProfile,
    TrainerReview,
    TrainerSpecialty,
    TrainerWorkingHours,
    User,
)
from app.schemas.trainers import (
    CertificateOut,
    OwnCertificateOut,
    OwnTrainerOut,
    SpecialtyOut,
    TrainerCard,
    TrainerPage,
    WorkingHours,
)
from app.services.consents import active_consent

MIN_CLIENTS_FOR_TOTAL = 3


def build_cards(db: Session, trainers: list[TrainerProfile]) -> list[TrainerCard]:
    """Sve dodatne podatke uzima odjednom, da lista ne pravi upit za svakog trenera."""
    ids = [t.id for t in trainers]
    user_ids = [t.user_id for t in trainers]
    city_ids = [t.city_id for t in trainers if t.city_id]
    users = {
        user.id: user
        for user in db.scalars(
            select(User).where(User.id.in_(user_ids)).options(joinedload(User.profile))
        )
    }
    cities = {city.id: city.name for city in db.scalars(select(City).where(City.id.in_(city_ids)))}
    specialties: dict[int, list[SpecialtyOut]] = {trainer_id: [] for trainer_id in ids}
    for trainer_id, specialty in db.execute(
        select(TrainerSpecialty.trainer_id, Specialty)
        .join(Specialty, Specialty.id == TrainerSpecialty.specialty_id)
        .where(TrainerSpecialty.trainer_id.in_(ids))
        .order_by(Specialty.name)
    ):
        specialties[trainer_id].append(SpecialtyOut.model_validate(specialty))
    verified = set(
        db.scalars(
            select(TrainerCertificate.trainer_id).where(
                TrainerCertificate.trainer_id.in_(ids),
                TrainerCertificate.status == ReviewStatus.approved,
            )
        )
    )
    ratings = {
        trainer_id: (round(float(average), 1), count)
        for trainer_id, average, count in db.execute(
            select(Collaboration.trainer_id, func.avg(TrainerReview.rating), func.count())
            .join(TrainerReview, TrainerReview.collaboration_id == Collaboration.id)
            .where(
                Collaboration.trainer_id.in_(ids), TrainerReview.status == ReviewStatus.approved
            )
            .group_by(Collaboration.trainer_id)
        )
    }
    return [
        TrainerCard(
            id=t.id,
            first_name=users[t.user_id].first_name,
            last_name=users[t.user_id].last_name,
            avatar_url=users[t.user_id].profile.avatar_url,
            headline=t.headline,
            city=cities.get(t.city_id),
            workplace=t.workplace,
            training_since=t.training_since,
            works_in_person=t.works_in_person,
            works_online=t.works_online,
            availability=t.availability,
            specialties=specialties[t.id],
            has_verified_certificate=t.id in verified,
            rating=ratings.get(t.id, (None, 0))[0],
            review_count=ratings.get(t.id, (None, 0))[1],
        )
        for t in trainers
    ]


def total_kg_lost(db: Session, trainer_id: int) -> float | None:
    """Zbir skinutih kilograma tokom saradnje, samo za klijente koji su to dozvolili.

    Sa manje od tri klijenta zbir bi mogao da otkrije nečiji lični rezultat.
    """
    collaborations = db.scalars(
        select(Collaboration).where(
            Collaboration.trainer_id == trainer_id, Collaboration.count_weight_loss
        )
    ).all()
    losses: dict[int, float] = {}
    for c in collaborations:
        if not active_consent(db, c.client_id, ConsentType.body_data):
            continue
        query = select(BodyMeasurement.weight_kg).where(
            BodyMeasurement.user_id == c.client_id,
            BodyMeasurement.weight_kg.is_not(None),
            BodyMeasurement.measured_on >= c.started_at.date(),
        )
        if c.ended_at is not None:
            query = query.where(BodyMeasurement.measured_on <= c.ended_at.date())
        weights = db.scalars(query.order_by(BodyMeasurement.measured_on, BodyMeasurement.id)).all()
        if len(weights) >= 2 and weights[0] > weights[-1]:
            losses[c.client_id] = losses.get(c.client_id, 0) + float(weights[0] - weights[-1])
    if len(losses) < MIN_CLIENTS_FOR_TOTAL:
        return None
    return round(sum(losses.values()), 1)


def site_kg_lost(db: Session) -> float | None:
    """Zbir za ceo sajt: samo zbirovi koji su već javni na profilima trenera.

    Kad bi ušli i treneri sa manje od tri klijenta, oduzimanjem javnih zbirova mogao bi da se
    otkrije rezultat jednog čoveka.
    """
    trainer_ids = db.scalars(
        select(Collaboration.trainer_id)
        .join(TrainerProfile, TrainerProfile.id == Collaboration.trainer_id)
        .join(User, User.id == TrainerProfile.user_id)
        .where(Collaboration.count_weight_loss, TrainerProfile.is_published, User.is_active)
        .group_by(Collaboration.trainer_id)
        .having(func.count(Collaboration.client_id.distinct()) >= MIN_CLIENTS_FOR_TOTAL)
    ).all()
    totals = [total for i in trainer_ids if (total := total_kg_lost(db, i)) is not None]
    return round(sum(totals), 1) if totals else None


def _client_counts(db: Session, trainer: TrainerProfile) -> dict:
    ever, active = db.execute(
        select(
            func.count(Collaboration.client_id.distinct()),
            func.count().filter(Collaboration.ended_at.is_(None)),
        ).where(Collaboration.trainer_id == trainer.id)
    ).one()
    free = None if trainer.max_clients is None else max(trainer.max_clients - active, 0)
    return {"client_count": ever, "free_places": free}


def _page_fields(db: Session, trainer: TrainerProfile) -> dict:
    hours = db.scalars(
        select(TrainerWorkingHours)
        .where(TrainerWorkingHours.trainer_id == trainer.id)
        .order_by(TrainerWorkingHours.weekday, TrainerWorkingHours.starts_at)
    )
    return build_cards(db, [trainer])[0].model_dump() | {
        "bio": trainer.bio,
        "contact_email": trainer.contact_email,
        "instagram": trainer.instagram,
        "youtube": trainer.youtube,
        "total_kg_lost": total_kg_lost(db, trainer.id),
        "working_hours": [WorkingHours.model_validate(h) for h in hours],
    } | _client_counts(db, trainer)


def _certificates(db: Session, trainer: TrainerProfile):
    return (
        select(TrainerCertificate)
        .where(TrainerCertificate.trainer_id == trainer.id)
        .order_by(TrainerCertificate.id)
    )


def build_page(db: Session, trainer: TrainerProfile) -> TrainerPage:
    """Javna stranica: samo odobreni sertifikati."""
    approved = _certificates(db, trainer).where(TrainerCertificate.status == ReviewStatus.approved)
    certificates = [CertificateOut.model_validate(c) for c in db.scalars(approved)]
    return TrainerPage(**_page_fields(db, trainer), certificates=certificates)


def build_own_page(db: Session, trainer: TrainerProfile) -> OwnTrainerOut:
    certificates = [
        OwnCertificateOut.model_validate(c) for c in db.scalars(_certificates(db, trainer))
    ]
    return OwnTrainerOut(
        **_page_fields(db, trainer),
        certificates=certificates,
        city_id=trainer.city_id,
        max_clients=trainer.max_clients,
        is_published=trainer.is_published,
    )
