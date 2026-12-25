"""Ograničenje broja pokušaja. Čuva se u bazi, pa važi i kada radi više servera."""

import hashlib
import hmac
import random
from datetime import datetime, timedelta, timezone

from fastapi import HTTPException, Request, status
from sqlalchemy import case, delete
from sqlalchemy.dialects.postgresql import insert
from sqlalchemy.orm import Session

from app.config import CLIENT_IP_HEADER, SECRET_KEY
from app.models import RateLimit


def client_ip(request: Request) -> str:
    if CLIENT_IP_HEADER and (value := request.headers.get(CLIENT_IP_HEADER)):
        return value.split(",")[0].strip()
    return request.client.host if request.client else "nepoznato"


def _key(action: str, who: str) -> str:
    """Email i IP adresa se ne čuvaju, već samo njihov otisak."""
    digest = hmac.new(SECRET_KEY.encode(), who.encode(), hashlib.sha256).hexdigest()
    return f"{action}:{digest}"


def allow(db: Session, action: str, who: str, limit: int, minutes: int) -> bool:
    """Broji pokušaj i vraća False kada je granica pređena."""
    now = datetime.now(timezone.utc)
    resets_at = now + timedelta(minutes=minutes)
    expired = RateLimit.resets_at <= now
    count = db.scalar(
        insert(RateLimit)
        .values(key=_key(action, who), count=1, resets_at=resets_at)
        .on_conflict_do_update(
            index_elements=["key"],
            set_={
                "count": case((expired, 1), else_=RateLimit.count + 1),
                "resets_at": case((expired, resets_at), else_=RateLimit.resets_at),
            },
        )
        .returning(RateLimit.count)
    )
    if random.random() < 0.01:
        db.execute(delete(RateLimit).where(RateLimit.resets_at <= now))
    db.commit()
    return count <= limit


def require(db: Session, action: str, who: str, limit: int, minutes: int) -> None:
    if not allow(db, action, who, limit, minutes):
        raise HTTPException(
            status.HTTP_429_TOO_MANY_REQUESTS, "Previše pokušaja. Sačekaj malo pa probaj ponovo."
        )


def clear(db: Session, action: str, who: str) -> None:
    db.execute(delete(RateLimit).where(RateLimit.key == _key(action, who)))
