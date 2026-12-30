"""Provere koje rute koriste: ko je prijavljen i da li je trener."""

from collections.abc import Callable
from typing import Annotated

from fastapi import BackgroundTasks, Cookie, Depends, HTTPException, Request, status
from sqlalchemy.orm import Session

from app.config import COOKIE_NAME, ON_VERCEL
from app.database import get_db
from app.models import TrainerProfile, User
from app.security import LOGIN, read_token

DbSession = Annotated[Session, Depends(get_db)]


class EmailTasks:
    """Šta da se uradi uz odgovor korisniku, na primer slanje emaila.

    Na tvom računaru to ide u pozadini, pa korisnik ne čeka. Vercel može da ugasi funkciju čim
    odgovor ode, i email se tada ne bi poslao, pa se tamo šalje odmah, pre odgovora.
    """

    def __init__(self, tasks: BackgroundTasks):
        self._tasks = tasks

    def add_task(self, run: Callable, *args) -> None:
        if ON_VERCEL:
            run(*args)
        else:
            self._tasks.add_task(run, *args)


Tasks = Annotated[EmailTasks, Depends()]

MAX_UPLOAD = 4 * 1024 * 1024  # Vercel prima najviše 4,5 MB


async def read_upload(request: Request) -> bytes:
    """Slika se šalje kao telo zahteva, bez forme. Čitanje staje čim pređe granicu."""
    data = bytearray()
    async for part in request.stream():
        data += part
        if len(data) > MAX_UPLOAD:
            raise HTTPException(status.HTTP_413_CONTENT_TOO_LARGE, "Slika je prevelika.")
    return bytes(data)


Upload = Annotated[bytes, Depends(read_upload)]


LoginCookie = Annotated[str | None, Cookie(alias=COOKIE_NAME, include_in_schema=False)]


def get_optional_user(db: DbSession, token: LoginCookie = None) -> User | None:
    """Za rute koje rade i bez prijave."""
    payload = read_token(LOGIN, token) if token else None
    user = db.get(User, payload["user_id"]) if payload else None
    if user is None or not user.is_active or user.session_version != payload.get("version"):
        return None
    return user


OptionalUser = Annotated[User | None, Depends(get_optional_user)]


def get_current_user(user: OptionalUser) -> User:
    if user is None:
        raise HTTPException(status.HTTP_401_UNAUTHORIZED, "Nisi prijavljen/a.")
    return user


# U ruti napiši `user: CurrentUser` i ruta radi samo za prijavljene korisnike
CurrentUser = Annotated[User, Depends(get_current_user)]


def get_current_trainer(user: CurrentUser) -> TrainerProfile:
    if user.trainer_profile is None:
        raise HTTPException(status.HTTP_403_FORBIDDEN, "Ovo je dostupno samo trenerima.")
    return user.trainer_profile


# U ruti napiši `trainer: CurrentTrainer` i ruta radi samo za trenere
CurrentTrainer = Annotated[TrainerProfile, Depends(get_current_trainer)]


def get_current_admin(user: CurrentUser) -> User:
    if not user.is_staff:
        raise HTTPException(status.HTTP_403_FORBIDDEN, "Ovo je dostupno samo administratorima.")
    return user


def get_current_editor(user: CurrentUser) -> User:
    if not (user.is_staff or user.can_write_posts):
        raise HTTPException(status.HTTP_403_FORBIDDEN, "Nemaš pravo da pišeš objave.")
    return user


CurrentEditor = Annotated[User, Depends(get_current_editor)]
