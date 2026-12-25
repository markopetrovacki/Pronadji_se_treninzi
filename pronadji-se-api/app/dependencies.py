"""Provere koje rute koriste: ko je prijavljen i da li je trener."""

from typing import Annotated

from fastapi import Cookie, Depends, HTTPException, status
from sqlalchemy.orm import Session

from app.config import COOKIE_NAME
from app.database import get_db
from app.models import TrainerProfile, User
from app.security import LOGIN, read_token

DbSession = Annotated[Session, Depends(get_db)]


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
