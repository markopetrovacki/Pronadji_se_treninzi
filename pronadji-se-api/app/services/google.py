"""Pravila za prijavu preko Google naloga."""

from sqlalchemy import func, select
from sqlalchemy.exc import IntegrityError
from sqlalchemy.orm import Session

from app.models import SocialAccount, User
from app.services.accounts import create_user

PROVIDER = "google"


class GoogleLoginError(Exception):
    """`code` ide u adresu frontenda, koji prema njemu prikazuje poruku."""

    def __init__(self, code: str):
        super().__init__(code)
        self.code = code


def _find_social(db: Session, google_id: str) -> SocialAccount | None:
    return db.scalar(
        select(SocialAccount).where(
            SocialAccount.provider == PROVIDER, SocialAccount.provider_uid == google_id
        )
    )


def _commit(db: Session) -> None:
    try:
        db.commit()
    except IntegrityError:
        db.rollback()
        raise GoogleLoginError("greska")


def login_with_google(db: Session, info: dict, accepted_terms: bool) -> User:
    """Nalazi ili pravi nalog za osobu koju je Google potvrdio."""
    social = _find_social(db, info["sub"])
    if social is not None:
        user = db.get_one(User, social.user_id)
    else:
        if not info.get("email") or info.get("email_verified") is not True:
            raise GoogleLoginError("email_nije_potvrdjen")
        email = info["email"].lower()

        user = db.scalar(select(User).where(User.email == email))
        if user is not None and user.email_verified_at is None:
            # Neko je mogao da napravi nalog sa tuđim emailom. Zato ne spajamo sami:
            # korisnik se prvo prijavi lozinkom, pa poveže Google (/auth/google/link).
            raise GoogleLoginError("prijavi_se_lozinkom")
        if user is None:
            if not accepted_terms:
                raise GoogleLoginError("prihvati_uslove")
            try:
                user = create_user(
                    db,
                    email=email,
                    first_name=(info.get("given_name") or info.get("name") or "")[:80],
                    last_name=(info.get("family_name") or "")[:80],
                    email_verified=True,
                )
            except IntegrityError:
                db.rollback()
                raise GoogleLoginError("greska")
        db.add(SocialAccount(user_id=user.id, provider=PROVIDER, provider_uid=info["sub"]))

    if not user.is_active:
        db.rollback()
        raise GoogleLoginError("nalog_iskljucen")
    user.last_login_at = func.now()
    _commit(db)
    return user


def link_google(db: Session, user_id: int, info: dict) -> User:
    """Povezuje Google sa nalogom na koji je korisnik već prijavljen."""
    user = db.get(User, user_id)
    if user is None or not user.is_active:
        raise GoogleLoginError("greska")

    social = _find_social(db, info["sub"])
    if social is not None and social.user_id != user.id:
        raise GoogleLoginError("google_vec_povezan")
    if social is None:
        db.add(SocialAccount(user_id=user.id, provider=PROVIDER, provider_uid=info["sub"]))

    same_email = (info.get("email") or "").lower() == user.email
    if same_email and info.get("email_verified") is True and user.email_verified_at is None:
        user.email_verified_at = func.now()
    _commit(db)
    return user
