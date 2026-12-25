"""Saglasnosti korisnika."""

from sqlalchemy import func, select, update
from sqlalchemy.orm import Session

from app.config import DOCUMENT_VERSION
from app.models import Consent, ConsentType


def active_consent(db: Session, user_id: int, consent_type: ConsentType) -> Consent | None:
    return db.scalar(
        select(Consent)
        .where(
            Consent.user_id == user_id,
            Consent.type == consent_type,
            Consent.withdrawn_at.is_(None),
        )
        .order_by(Consent.id.desc())
        .limit(1)
    )


def withdraw_consent(db: Session, user_id: int, consent_type: ConsentType) -> None:
    db.execute(
        update(Consent)
        .where(
            Consent.user_id == user_id,
            Consent.type == consent_type,
            Consent.withdrawn_at.is_(None),
        )
        .values(withdrawn_at=func.now())
    )


def grant_consent(db: Session, user_id: int, consent_type: ConsentType) -> Consent:
    """Ako važeća saglasnost za trenutnu verziju teksta već postoji, vraća nju."""
    current = active_consent(db, user_id, consent_type)
    if current is not None and current.document_version == DOCUMENT_VERSION:
        return current
    withdraw_consent(db, user_id, consent_type)
    consent = Consent(user_id=user_id, type=consent_type, document_version=DOCUMENT_VERSION)
    db.add(consent)
    db.flush()
    return consent
