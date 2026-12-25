"""Telesna merenja prijavljenog korisnika."""

from typing import Annotated

from fastapi import APIRouter, Depends, HTTPException, Query, status
from sqlalchemy import select
from sqlalchemy.orm import Session

from app.dependencies import CurrentUser, DbSession
from app.models import BodyMeasurement, ConsentType, User
from app.schemas.measurements import (
    MeasurementCreate,
    MeasurementOut,
    MeasurementUpdate,
)
from app.services import notifications
from app.services.collaborations import active_collaboration
from app.services.consents import active_consent
from app.services.measurements import check_measurement, to_measurement_out
from app.services.sharing import BODY_SCOPES, visible_scopes

router = APIRouter(prefix="/measurements", tags=["Merenja"])


def require_body_data_consent(user: CurrentUser, db: DbSession) -> None:
    if active_consent(db, user.id, ConsentType.body_data) is None:
        raise HTTPException(
            status.HTTP_403_FORBIDDEN, "Prvo prihvati saglasnost za telesne podatke."
        )


def get_own_measurement(db: Session, user: User, measurement_id: int) -> BodyMeasurement:
    measurement = db.scalar(
        select(BodyMeasurement).where(
            BodyMeasurement.id == measurement_id, BodyMeasurement.user_id == user.id
        )
    )
    if measurement is None:
        raise HTTPException(status.HTTP_404_NOT_FOUND, "Merenje ne postoji.")
    return measurement


def stop_if_invalid(measurement: BodyMeasurement) -> None:
    if error := check_measurement(measurement):
        raise HTTPException(status.HTTP_422_UNPROCESSABLE_CONTENT, error)


@router.get("")
def list_measurements(
    user: CurrentUser,
    db: DbSession,
    limit: Annotated[int, Query(ge=1, le=100)] = 50,
    offset: Annotated[int, Query(ge=0)] = 0,
) -> list[MeasurementOut]:
    """Istorija merenja, najnovije prvo."""
    rows = db.scalars(
        select(BodyMeasurement)
        .where(BodyMeasurement.user_id == user.id)
        .order_by(BodyMeasurement.measured_on.desc(), BodyMeasurement.id.desc())
        .limit(limit)
        .offset(offset)
    )
    return [to_measurement_out(m, user.profile.height_cm) for m in rows]


@router.post(
    "",
    status_code=status.HTTP_201_CREATED,
    dependencies=[Depends(require_body_data_consent)],
)
def create_measurement(
    data: MeasurementCreate, user: CurrentUser, db: DbSession
) -> MeasurementOut:
    measurement = BodyMeasurement(user_id=user.id, entered_by=user.id, **data.model_dump())
    stop_if_invalid(measurement)
    db.add(measurement)
    # Treneru se javlja samo ako mu je korisnik podelio telesne podatke
    collaboration = active_collaboration(db, user.id)
    if collaboration and visible_scopes(db, collaboration) & BODY_SCOPES:
        notifications.tell_trainer(db, user, "nova_merenja", "Novo merenje")
    db.commit()
    return to_measurement_out(measurement, user.profile.height_cm)


@router.patch("/{measurement_id}", dependencies=[Depends(require_body_data_consent)])
def update_measurement(
    measurement_id: int, data: MeasurementUpdate, user: CurrentUser, db: DbSession
) -> MeasurementOut:
    measurement = get_own_measurement(db, user, measurement_id)
    for name, value in data.model_dump(exclude_unset=True).items():
        setattr(measurement, name, value)
    stop_if_invalid(measurement)
    measurement.updated_by = user.id
    db.commit()
    return to_measurement_out(measurement, user.profile.height_cm)


@router.delete("/{measurement_id}", status_code=status.HTTP_204_NO_CONTENT)
def delete_measurement(measurement_id: int, user: CurrentUser, db: DbSession) -> None:
    db.delete(get_own_measurement(db, user, measurement_id))
    db.commit()
