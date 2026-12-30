"""Registracija, prijava i odjava."""

from fastapi import APIRouter, HTTPException, Request, Response, status
from sqlalchemy import func, select
from sqlalchemy.exc import IntegrityError

from app.config import COOKIE_NAME, COOKIE_SECURE, LOGIN_DAYS
from app.dependencies import CurrentUser, DbSession, Tasks
from app.models import User
from app.schemas.auth import LoginIn, RegisterIn, UserOut
from app.security import LOGIN, create_token, hash_password, verify_password
from app.services import emails, limits
from app.services.accounts import create_user

router = APIRouter(prefix="/auth", tags=["Prijava"])


def set_login_cookie(response: Response, user: User) -> None:
    response.set_cookie(
        COOKIE_NAME,
        create_token(LOGIN, user.id, version=user.session_version),
        max_age=LOGIN_DAYS * 24 * 60 * 60,
        httponly=True,  # JavaScript ne može da pročita token
        secure=COOKIE_SECURE,
        samesite="lax",
    )


def to_user_out(user: User) -> UserOut:
    return UserOut(
        id=user.id,
        email=user.email,
        first_name=user.first_name,
        last_name=user.last_name,
        avatar_url=user.profile.avatar_url if user.profile else None,
        is_trainer=user.trainer_profile is not None,
        is_admin=user.is_staff,
        can_write_posts=user.is_staff or user.can_write_posts,
        email_verified=user.email_verified_at is not None,
    )


@router.post("/register", status_code=status.HTTP_201_CREATED)
def register(
    data: RegisterIn, request: Request, response: Response, db: DbSession, tasks: Tasks
) -> UserOut:
    limits.require(db, "register-ip", limits.client_ip(request), limit=10, minutes=60)
    try:
        user = create_user(
            db,
            email=data.email,
            first_name=data.first_name,
            last_name=data.last_name,
            birth_date=data.birth_date,
            password_hash=hash_password(data.password),
        )
        db.commit()
    except IntegrityError:
        db.rollback()
        raise HTTPException(status.HTTP_409_CONFLICT, "Nalog sa ovim emailom već postoji.")

    tasks.add_task(emails.send_email, *emails.verification_email(user))
    set_login_cookie(response, user)
    return to_user_out(user)


@router.post("/login")
def login(data: LoginIn, request: Request, response: Response, db: DbSession) -> UserOut:
    # Granica je po emailu i adresi zajedno, da neko drugi ne bi mogao da ti zaključa nalog
    ip = limits.client_ip(request)
    limits.require(db, "login-ip", ip, limit=60, minutes=15)
    limits.require(db, "login", f"{data.email}|{ip}", limit=8, minutes=15)
    user = db.scalar(select(User).where(User.email == data.email))
    password_ok = verify_password(data.password, user.password_hash if user else None)
    if user is None or not password_ok:
        raise HTTPException(status.HTTP_401_UNAUTHORIZED, "Pogrešan email ili lozinka.")
    if not user.is_active:
        # Ovo vidi samo onaj ko zna lozinku
        raise HTTPException(
            status.HTTP_403_FORBIDDEN,
            "Ovaj nalog je zatvoren. Razlog smo ti poslali na email. Ako misliš da je greška, piši nam.",
        )

    limits.clear(db, "login", f"{data.email}|{ip}")
    user.last_login_at = func.now()
    db.commit()

    set_login_cookie(response, user)
    return to_user_out(user)


@router.post("/logout", status_code=status.HTTP_204_NO_CONTENT)
def logout(response: Response) -> None:
    response.delete_cookie(COOKIE_NAME, httponly=True, secure=COOKIE_SECURE, samesite="lax")


@router.get("/me")
def me(user: CurrentUser) -> UserOut:
    return to_user_out(user)
