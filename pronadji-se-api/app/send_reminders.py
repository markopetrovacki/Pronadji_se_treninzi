"""Podsetnik za novo merenje. Pokreće se jednom dnevno: python -m app.send_reminders

Šalje se korisniku čije je poslednje merenje bilo pre tačno 90 dana.
"""

from datetime import timedelta

from sqlalchemy import exists, func, select

from app.config import FRONTEND_URL
from app.database import SessionLocal
from app.models import BodyMeasurement, Consent, ConsentType, NotificationSettings, User
from app.services.emails import send_email
from app.services.plans import today

REMINDER_DAYS = 90


def main() -> None:
    with SessionLocal() as db:
        last_day = (
            select(func.max(BodyMeasurement.measured_on))
            .where(BodyMeasurement.user_id == User.id)
            .scalar_subquery()
        )
        addresses = db.scalars(
            select(User.email)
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
                last_day == today() - timedelta(days=REMINDER_DAYS),
            )
        ).all()
    for address in addresses:
        send_email(
            address,
            "Vreme je za novo merenje",
            "Zdravo!\n\nProšlo je tri meseca od tvog poslednjeg merenja. Ako želiš, upiši novo: "
            f"{FRONTEND_URL}/moj-profil\n\n"
            "Podsetnik možeš da isključiš u podešavanjima.\n\nPronađi se",
        )
    print(f"Poslato podsetnika: {len(addresses)}")


if __name__ == "__main__":
    main()
