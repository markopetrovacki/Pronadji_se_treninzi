"""Bezbednost naloga: potvrda emaila, lozinka, odjava svuda i brisanje naloga."""

from time import monotonic, sleep

from fastapi import APIRouter, HTTPException, Request, Response, status
from sqlalchemy import delete, func, select

from app.config import COOKIE_NAME, COOKIE_SECURE, ON_VERCEL
from app.dependencies import CurrentUser, DbSession, Tasks
from app.models import SocialAccount, User
from app.routers.auth import set_login_cookie
from app.schemas.auth import (
    ChangePasswordIn,
    DeleteAccountIn,
    ForgotPasswordIn,
    ResetPasswordIn,
    SecurityOut,
    TokenIn,
)
from app.security import (
    RESET_PASSWORD,
    VERIFY_EMAIL,
    hash_password,
    read_token,
    verify_password,
)
from app.services import emails, limits, my_data
from app.services.accounts_delete import delete_account
from app.services.google import PROVIDER

router = APIRouter(prefix="/auth", tags=["Bezbednost naloga"])

FORGOT_SECONDS = 4
INVALID_LINK = "Link nije ispravan ili je istekao. Zatraži novi."


def remove_login_cookie(response: Response) -> None:
    response.delete_cookie(COOKIE_NAME, httponly=True, secure=COOKIE_SECURE, samesite="lax")


# ---------- POTVRDA EMAILA ----------


@router.post("/verify-email/send", status_code=status.HTTP_204_NO_CONTENT)
def send_verification(user: CurrentUser, db: DbSession, tasks: Tasks) -> None:
    if user.email_verified_at is not None:
        raise HTTPException(status.HTTP_409_CONFLICT, "Email je već potvrđen.")
    limits.require(db, "verify-send", str(user.id), limit=3, minutes=60)
    tasks.add_task(emails.send_email, *emails.verification_email(user))


@router.post("/verify-email", status_code=status.HTTP_204_NO_CONTENT)
def verify_email(data: TokenIn, db: DbSession) -> None:
    payload = read_token(VERIFY_EMAIL, data.token)
    user = db.get(User, payload["user_id"]) if payload else None
    if user is None or user.email != payload.get("email"):
        raise HTTPException(status.HTTP_400_BAD_REQUEST, INVALID_LINK)
    if user.email_verified_at is None:
        user.email_verified_at = func.now()
        db.commit()


# ---------- LOZINKA ----------


@router.post("/forgot-password", status_code=status.HTTP_204_NO_CONTENT)
def forgot_password(
    data: ForgotPasswordIn, request: Request, db: DbSession, tasks: Tasks
) -> None:
    """Odgovor je uvek isti i jednako traje, da ne otkriva da li nalog postoji."""
    started = monotonic()
    limits.require(db, "forgot-ip", limits.client_ip(request), limit=20, minutes=60)
    allowed = limits.allow(db, "forgot-email", data.email, limit=3, minutes=60)
    user = db.scalar(select(User).where(User.email == data.email))
    if allowed and user is not None and user.is_active:
        tasks.add_task(emails.send_email, *emails.reset_email(user))
    if ON_VERCEL:  # tu se email šalje pre odgovora
        db.close()
        sleep(max(0, FORGOT_SECONDS - (monotonic() - started)))


@router.post("/reset-password", status_code=status.HTTP_204_NO_CONTENT)
def reset_password(
    data: ResetPasswordIn, response: Response, db: DbSession, tasks: Tasks
) -> None:
    """Posle ovoga se korisnik prijavljuje novom lozinkom."""
    payload = read_token(RESET_PASSWORD, data.token)
    user = db.get(User, payload["user_id"], with_for_update=True) if payload else None
    # Verzija se menja pri svakoj promeni lozinke, pa link radi samo jednom
    if user is None or not user.is_active or user.session_version != payload.get("version"):
        raise HTTPException(status.HTTP_400_BAD_REQUEST, INVALID_LINK)
    if user.email_verified_at is None:
        # Nalog je mogao da napravi neko drugi sa ovim emailom. Vlasnik emaila ga sada preuzima,
        # pa se uklanja i Google nalog koji je možda povezan pre toga.
        db.execute(delete(SocialAccount).where(SocialAccount.user_id == user.id))
        user.email_verified_at = func.now()
    user.password_hash = hash_password(data.password)
    user.session_version += 1
    db.commit()
    remove_login_cookie(response)
    tasks.add_task(emails.send_email, *emails.password_changed_email(user))


@router.post("/change-password", status_code=status.HTTP_204_NO_CONTENT)
def change_password(
    data: ChangePasswordIn,
    user: CurrentUser,
    response: Response,
    db: DbSession,
    tasks: Tasks,
) -> None:
    """Odjavljuje sve druge uređaje, a ovaj ostaje prijavljen."""
    if user.password_hash is None:
        raise HTTPException(
            status.HTTP_409_CONFLICT,
            "Prijavljuješ se preko Google-a. Lozinku dodaj preko opcije Zaboravljena lozinka.",
        )
    limits.require(db, "password-check", str(user.id), limit=8, minutes=15)
    if not verify_password(data.current_password, user.password_hash):
        raise HTTPException(status.HTTP_403_FORBIDDEN, "Trenutna lozinka nije tačna.")
    user.password_hash = hash_password(data.new_password)
    user.session_version += 1
    db.commit()
    set_login_cookie(response, user)
    tasks.add_task(emails.send_email, *emails.password_changed_email(user))


# ---------- PODEŠAVANJA NALOGA ----------


@router.get("/security")
def get_security(user: CurrentUser, db: DbSession) -> SecurityOut:
    google = db.scalar(
        select(SocialAccount.id).where(
            SocialAccount.user_id == user.id, SocialAccount.provider == PROVIDER
        )
    )
    return SecurityOut(
        has_password=user.password_hash is not None, google_connected=google is not None
    )


@router.get("/my-data")
def download_my_data(user: CurrentUser, db: DbSession) -> dict:
    """Sve što čuvamo o korisniku. Lozinka se ne šalje ni u zaštićenom obliku."""
    limits.require(db, "my-data", str(user.id), limit=5, minutes=60)
    return my_data.collect(db, user)


# ---------- ODJAVA I BRISANJE ----------


@router.post("/logout-all", status_code=status.HTTP_204_NO_CONTENT)
def logout_everywhere(user: CurrentUser, response: Response, db: DbSession) -> None:
    user.session_version += 1
    db.commit()
    remove_login_cookie(response)


@router.post("/delete-account", status_code=status.HTTP_204_NO_CONTENT)
def remove_account(
    data: DeleteAccountIn,
    user: CurrentUser,
    response: Response,
    db: DbSession,
    tasks: Tasks,
) -> None:
    """Trajno briše nalog i sve lične podatke. Ne može da se vrati."""
    limits.require(db, "password-check", str(user.id), limit=8, minutes=15)
    if data.confirm_email != user.email:
        raise HTTPException(status.HTTP_403_FORBIDDEN, "Email se ne poklapa sa tvojim nalogom.")
    if user.password_hash is not None and not verify_password(
        data.password or "", user.password_hash
    ):
        raise HTTPException(status.HTTP_403_FORBIDDEN, "Lozinka nije tačna.")
    email = user.email
    delete_account(db, user)
    remove_login_cookie(response)
    tasks.add_task(
        emails.send_email,
        email,
        "Nalog je obrisan",
        "Zdravo!\n\nTvoj nalog i lični podaci su trajno obrisani.\n\nPronađi se",
    )
