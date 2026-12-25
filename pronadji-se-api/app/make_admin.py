"""Daje nalogu pristup admin delu: python -m app.make_admin tvoj@email.com"""

import sys

from sqlalchemy import select

from app.database import SessionLocal
from app.models import User


def main() -> None:
    if len(sys.argv) != 2:
        sys.exit("Upiši email: python -m app.make_admin tvoj@email.com")
    with SessionLocal() as db:
        user = db.scalar(select(User).where(User.email == sys.argv[1].strip().lower()))
        if user is None:
            sys.exit("Nalog sa tim emailom ne postoji. Prvo se registruj.")
        user.is_staff = True
        db.commit()
        print(f"{user.email} je sada administrator.")


if __name__ == "__main__":
    main()
