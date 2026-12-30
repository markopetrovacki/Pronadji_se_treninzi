"""Moj profil, gradovi i saglasnost za telesne podatke."""

from fastapi import APIRouter, HTTPException, status
from sqlalchemy import delete, select, update
from sqlalchemy.exc import IntegrityError

from app.dependencies import CurrentUser, DbSession, Upload
from app.models import BodyMeasurement, City, CollaborationRequest, Consent, ConsentType, User
from app.schemas.profile import CityOut, ConsentOut, ProfileOut, ProfileUpdate
from app.services import images, limits
from app.services.consents import grant_consent, withdraw_consent
from app.services.goals import delete_body_goals
from app.services.sharing import revoke_body_scopes

router = APIRouter(tags=["Moj profil"])


def to_profile_out(user: User) -> ProfileOut:
    profile_fields = {
        name: getattr(user.profile, name)
        for name in ProfileOut.model_fields
        if name not in ("first_name", "last_name", "email", "member_since")
    }
    return ProfileOut(
        first_name=user.first_name,
        last_name=user.last_name,
        email=user.email,
        member_since=user.created_at,
        **profile_fields,
    )


@router.get("/cities")
def list_cities(db: DbSession) -> list[CityOut]:
    return db.scalars(select(City).order_by(City.name)).all()


@router.get("/profile")
def get_profile(user: CurrentUser) -> ProfileOut:
    return to_profile_out(user)


@router.patch("/profile")
def update_profile(data: ProfileUpdate, user: CurrentUser, db: DbSession) -> ProfileOut:
    changes = data.model_dump(exclude_unset=True)
    if changes.get("city_id") is not None and db.get(City, changes["city_id"]) is None:
        raise HTTPException(status.HTTP_404_NOT_FOUND, "Grad ne postoji.")

    for name, value in changes.items():
        # Ime i prezime su u tabeli users, sve ostalo je u tabeli profiles
        target = user if name in ("first_name", "last_name") else user.profile
        setattr(target, name, value)
    try:
        db.commit()
    except IntegrityError:
        db.rollback()
        raise HTTPException(status.HTTP_409_CONFLICT, "Korisničko ime je zauzeto.")
    return to_profile_out(user)


@router.put("/profile/avatar")
def save_avatar(user: CurrentUser, data: Upload, db: DbSession) -> ProfileOut:
    """Telo zahteva je sama slika. Nova slika zamenjuje staru."""
    limits.require(db, "image", str(user.id), limit=20, minutes=60)
    old = user.profile.avatar_url
    user.profile.avatar_url = images.save(data, images.PROFILES, square=400)
    db.commit()
    images.remove(old)
    return to_profile_out(user)


@router.delete("/profile/avatar")
def delete_avatar(user: CurrentUser, db: DbSession) -> ProfileOut:
    old = user.profile.avatar_url
    user.profile.avatar_url = None
    db.commit()
    images.remove(old)
    return to_profile_out(user)


@router.get("/consents")
def list_consents(user: CurrentUser, db: DbSession) -> list[ConsentOut]:
    """Saglasnosti koje trenutno važe."""
    return db.scalars(
        select(Consent)
        .where(Consent.user_id == user.id, Consent.withdrawn_at.is_(None))
        .order_by(Consent.id)
    ).all()


@router.put("/consents/body-data")
def grant_body_data(user: CurrentUser, db: DbSession) -> ConsentOut:
    consent = grant_consent(db, user.id, ConsentType.body_data)
    db.commit()
    return consent


@router.delete("/consents/body-data", status_code=status.HTTP_204_NO_CONTENT)
def withdraw_body_data(
    user: CurrentUser, db: DbSession, delete_measurements: bool = False
) -> None:
    """Povlači saglasnost. Uz delete_measurements=true trajno briše i sve telesne podatke:
    merenja, telesne ciljeve, visinu i povrede upisane u zahteve trenerima."""
    withdraw_consent(db, user.id, ConsentType.body_data)
    revoke_body_scopes(db, user.id)
    if delete_measurements:
        db.execute(delete(BodyMeasurement).where(BodyMeasurement.user_id == user.id))
        delete_body_goals(db, user.id)
        user.profile.height_cm = None
        db.execute(
            update(CollaborationRequest)
            .where(CollaborationRequest.client_id == user.id)
            .values(injuries=None)
        )
    db.commit()
