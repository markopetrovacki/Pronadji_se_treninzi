"""Lozinke i tokeni."""

from datetime import datetime, timedelta, timezone

import jwt
from pwdlib import PasswordHash

from app.config import LOGIN_DAYS, SECRET_KEY

ALGORITHM = "HS256"
password_hasher = PasswordHash.recommended()

# Koristi se kad nalog ne postoji, da odgovor traje isto i ne otkriva koji emailovi postoje
DUMMY_HASH = password_hasher.hash("lozinka-koja-se-ne-koristi")

# Svaki token ima svrhu, pa link iz emaila ne može da se iskoristi kao prijava
LOGIN = "login"
VERIFY_EMAIL = "verify_email"
RESET_PASSWORD = "reset_password"
LIFETIME = {
    LOGIN: timedelta(days=LOGIN_DAYS),
    VERIFY_EMAIL: timedelta(days=2),
    RESET_PASSWORD: timedelta(hours=1),
}


def hash_password(password: str) -> str:
    return password_hasher.hash(password)


def verify_password(password: str, password_hash: str | None) -> bool:
    """Vraća False i kada nalog nema lozinku (prijava samo preko Google-a)."""
    matches = password_hasher.verify(password, password_hash or DUMMY_HASH)
    return matches and password_hash is not None


def create_token(purpose: str, user_id: int, **data) -> str:
    payload = data | {
        "sub": str(user_id),
        "purpose": purpose,
        "exp": datetime.now(timezone.utc) + LIFETIME[purpose],
    }
    return jwt.encode(payload, SECRET_KEY, algorithm=ALGORITHM)


def read_token(purpose: str, token: str) -> dict | None:
    """Vraća sadržaj tokena, ili None ako je neispravan, istekao ili za drugu namenu."""
    try:
        payload = jwt.decode(
            token, SECRET_KEY, algorithms=[ALGORITHM], options={"require": ["sub", "exp"]}
        )
        if payload.get("purpose") != purpose:
            return None
        return payload | {"user_id": int(payload["sub"])}
    except (jwt.InvalidTokenError, ValueError):
        return None
