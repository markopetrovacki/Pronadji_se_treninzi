"""Podsetnik za novo merenje, 90 dana posle poslednjeg.

Na pravom sajtu ga jednom dnevno pokreće Vercel (vercel.json > crons), preko app/routers/cron.py.
Na tvom računaru: python -m app.send_reminders
"""

from datetime import timedelta

from sqlalchemy import exists, func, select

from app.config import FRONTEND_URL
from app.database import SessionLocal
from app.models import BodyMeasurement, Consent, ConsentType, NotificationSettings, User
from app.services import limits
from app.services.emails import send_email
from app.services.plans import today

REMINDER_DAYS = 90
# Ako slanje jednog dana ne uspe, podsetnik može da stigne i narednih dana
LATEST_DAYS = REMINDER_DAYS + 6


def send_reminders() -> int:
    """Vraća broj poslatih podsetnika. Isti korisnik ga dobija jednom, i ako se pokrene više puta."""
    with SessionLocal() as db:
        last_day = (
            select(func.max(BodyMeasurement.measured_on))
            .where(BodyMeasurement.user_id == User.id)
            .scalar_subquery()
        )
        users = db.execute(
            select(User.id, User.email)
            .join(NotificationSettings, NotificationSettings.user_id == User.id)
            .where(
                User.is_active,
                User.email_verified_at.is_not(None),
                NotificationSettings.measurement_reminder,
                exists().where(
                    Consent.user_id == User.id,
                    Consent.type == ConsentType.body_data,
                    Consent.withdrawn_at.is_(None),
                ),
                last_day.between(
                    today() - timedelta(days=LATEST_DAYS), today() - timedelta(days=REMINDER_DAYS)
                ),
            )
        ).all()
        addresses = [
            email
            for user_id, email in users
            if limits.allow(db, "reminder", str(user_id), limit=1, minutes=30 * 24 * 60)
        ]
    for address in addresses:
        send_email(
            address,
            "Vreme je za novo merenje",
            "Zdravo!\n\nProšlo je tri meseca od tvog poslednjeg merenja. Ako želiš, upiši novo: "
            f"{FRONTEND_URL}/moj-profil\n\n"
            "Podsetnik možeš da isključiš u podešavanjima.\n\nPronađi se",
        )
    return len(addresses)


if __name__ == "__main__":
    print(f"Poslato podsetnika: {send_reminders()}")
