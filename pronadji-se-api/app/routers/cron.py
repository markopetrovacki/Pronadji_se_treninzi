"""Poslovi koje Vercel sam pokreće po rasporedu iz vercel.json."""

import hmac
from typing import Annotated

from fastapi import APIRouter, Header, HTTPException, status

from app.config import CRON_SECRET
from app.send_reminders import send_reminders

router = APIRouter(prefix="/cron", include_in_schema=False)


@router.get("/podsetnici")
def reminders(authorization: Annotated[str, Header()] = "") -> dict[str, int]:
    """Bez tačnog ključa CRON_SECRET niko spolja ne može da pokrene slanje."""
    expected = f"Bearer {CRON_SECRET}".encode()
    if not CRON_SECRET or not hmac.compare_digest(authorization.encode(), expected):
        raise HTTPException(status.HTTP_401_UNAUTHORIZED, "Nije dozvoljeno.")
    return {"sent": send_reminders()}
