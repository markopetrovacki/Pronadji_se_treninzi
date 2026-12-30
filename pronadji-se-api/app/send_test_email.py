"""Proverava da li slanje emailova radi, i kaže šta nije u redu.

    python -m app.send_test_email tvoj@email.com
"""

import smtplib
import sys

from app.config import EMAIL_FROM, SMTP_HOST, SMTP_PORT
from app.services.emails import deliver


def main() -> None:
    if len(sys.argv) != 2 or "@" not in sys.argv[1]:
        sys.exit("Upiši adresu: python -m app.send_test_email tvoj@email.com")
    if not SMTP_HOST:
        sys.exit("SMTP_HOST u .env fajlu je prazan, pa se emailovi samo ispisuju u terminalu.")
    try:
        deliver(
            sys.argv[1],
            "Proba slanja",
            "Zdravo!\n\nAko ovo čitaš, slanje emailova radi.\n\nPronađi se",
        )
    except smtplib.SMTPAuthenticationError:
        sys.exit(
            "Prijava na email server nije uspela. Proveri SMTP_USER i SMTP_PASSWORD. "
            "Za Gmail je potrebna lozinka za aplikacije, a ne obična lozinka."
        )
    except (smtplib.SMTPException, OSError) as error:
        sys.exit(f"Email nije poslat ({SMTP_HOST}:{SMTP_PORT}): {error}")
    print(f"Email je poslat na {sys.argv[1]}, pošiljalac je {EMAIL_FROM}. Pogledaj i Spam.")


if __name__ == "__main__":
    main()
