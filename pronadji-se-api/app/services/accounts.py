"""Pravljenje naloga, zajedničko za registraciju lozinkom i preko Google-a."""

from datetime import date

from sqlalchemy import func
from sqlalchemy.orm import Session

from app.config import DOCUMENT_VERSION
from app.models import Consent, ConsentType, NotificationSettings, Profile, User


def create_user(
    db: Session,
    *,
    email: str,
    first_name: str,
    last_name: str,
    birth_date: date | None = None,
    password_hash: str | None = None,
    email_verified: bool = False,
) -> User:
    """Pravi nalog sa profilom i saglasnostima. Pozovi tek kad korisnik prihvati uslove.

    Ne radi commit, to radi onaj ko je pozvao. Baca IntegrityError ako email već postoji.
    """
    user = User(
        email=email,
        password_hash=password_hash,
        first_name=first_name,
        last_name=last_name,
        email_verified_at=func.now() if email_verified else None,
        last_login_at=func.now(),
        profile=Profile(birth_date=birth_date),
    )
    db.add(user)
    db.flush()  # dobijamo ID korisnika, ali još ništa nije trajno

    db.add(NotificationSettings(user_id=user.id))
    for consent_type in (ConsentType.terms, ConsentType.privacy):
        db.add(Consent(user_id=user.id, type=consent_type, document_version=DOCUMENT_VERSION))
    return user
