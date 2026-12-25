"""Šta trener sme da vidi. Sve provere pristupa podacima klijenta idu kroz ovaj fajl."""

from sqlalchemy import func, select, update
from sqlalchemy.orm import Session

from app.models import (
    BodyMeasurement,
    Collaboration,
    CollaborationRequest,
    ConsentType,
    SharingPermission,
    SharingScope,
    User,
)
from app.schemas.measurements import ClientMeasurementOut, MeasurementOut
from app.services.consents import active_consent
from app.services.measurements import to_measurement_out

# Za ove podatke mora da važi i saglasnost body_data
BODY_SCOPES = {
    SharingScope.weight_height,
    SharingScope.body_composition,
    SharingScope.measurements,
}

# Polja merenja koja otvara svaka dozvola. Mase masti, mišića i ostalog u kilogramima traže obe
# dozvole, jer bi se iz kilograma i procenta mogla izračunati telesna masa.
WEIGHT_FIELDS = {"weight_kg", "bmi"}
COMPOSITION_FIELDS = {
    "body_fat_pct",
    "muscle_mass_pct",
    "body_water_pct",
    "protein_pct",
    "bone_mineral_pct",
    "visceral_fat_level",
    "body_score",
}
COMPOSITION_KG_FIELDS = {
    "body_fat_kg",
    "muscle_mass_kg",
    "body_water_kg",
    "protein_kg",
    "bone_mineral_kg",
}
ALWAYS_VISIBLE = {"id", "measured_on", "source"}


def granted_scopes(db: Session, request_id: int) -> set[SharingScope]:
    """Dozvole koje je korisnik dao uz zahtev i nije ih povukao."""
    return set(
        db.scalars(
            select(SharingPermission.scope).where(
                SharingPermission.request_id == request_id,
                SharingPermission.revoked_at.is_(None),
            )
        )
    )


def visible_scopes(db: Session, collaboration: Collaboration) -> set[SharingScope]:
    """Šta trener vidi baš sada: saradnja traje, dozvola važi i saglasnost važi."""
    if collaboration.ended_at is not None:
        return set()
    scopes = granted_scopes(db, collaboration.request_id)
    if active_consent(db, collaboration.client_id, ConsentType.body_data) is None:
        scopes -= BODY_SCOPES
    return scopes


def set_scopes(db: Session, request_id: int, wanted: set[SharingScope]) -> None:
    current = granted_scopes(db, request_id)
    if removed := current - wanted:
        db.execute(
            update(SharingPermission)
            .where(
                SharingPermission.request_id == request_id,
                SharingPermission.scope.in_(removed),
                SharingPermission.revoked_at.is_(None),
            )
            .values(revoked_at=func.now())
        )
    for scope in wanted - current:
        db.add(SharingPermission(request_id=request_id, scope=scope))


def revoke_body_scopes(db: Session, user_id: int) -> None:
    """Kad korisnik povuče saglasnost, gasi i dozvole, da se ne vrate same uz novu saglasnost."""
    own_requests = select(CollaborationRequest.id).where(CollaborationRequest.client_id == user_id)
    db.execute(
        update(SharingPermission)
        .where(
            SharingPermission.request_id.in_(own_requests),
            SharingPermission.scope.in_(BODY_SCOPES),
            SharingPermission.revoked_at.is_(None),
        )
        .values(revoked_at=func.now())
        .execution_options(synchronize_session=False)
    )


def filter_measurement(out: MeasurementOut, scopes: set[SharingScope]) -> MeasurementOut:
    allowed = set(ALWAYS_VISIBLE)
    if SharingScope.weight_height in scopes:
        allowed |= WEIGHT_FIELDS
    if SharingScope.body_composition in scopes:
        allowed |= COMPOSITION_FIELDS
        if SharingScope.weight_height in scopes:
            allowed |= COMPOSITION_KG_FIELDS
    if SharingScope.measurements in scopes:
        allowed |= {name for name in MeasurementOut.model_fields if name.endswith("_cm")}
    return out.model_copy(
        update={name: None for name in MeasurementOut.model_fields if name not in allowed}
    )


def shared_measurements(
    db: Session, client: User, scopes: set[SharingScope], limit: int = 50, offset: int = 0
) -> list[ClientMeasurementOut]:
    """Bez dozvole `measurements` trener dobija samo poslednje merenje, a ne istoriju."""
    if not scopes & BODY_SCOPES:
        return []
    if SharingScope.measurements not in scopes:
        limit, offset = 1, 0
    rows = db.scalars(
        select(BodyMeasurement)
        .where(BodyMeasurement.user_id == client.id)
        .order_by(BodyMeasurement.measured_on.desc(), BodyMeasurement.id.desc())
        .limit(limit)
        .offset(offset)
    )
    return [
        ClientMeasurementOut(
            **filter_measurement(
                to_measurement_out(m, client.profile.height_cm), scopes
            ).model_dump(),
            by_trainer=m.entered_by != client.id,
        )
        for m in rows
    ]
