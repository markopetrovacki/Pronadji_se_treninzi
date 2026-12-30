"""Slanje emailova. Iz ruta pozivaj preko `tasks: Tasks` (app/dependencies.py)."""

import logging
import smtplib
from email.message import EmailMessage

from app.config import (
    ADMIN_EMAIL,
    EMAIL_FROM,
    FRONTEND_URL,
    SMTP_HOST,
    SMTP_PASSWORD,
    SMTP_PORT,
    SMTP_USER,
)
from app.models import User
from app.security import RESET_PASSWORD, VERIFY_EMAIL, create_token

logger = logging.getLogger("uvicorn.error")


def deliver(to: str, subject: str, body: str) -> None:
    """Šalje email. Ako slanje ne uspe, baca grešku."""
    message = EmailMessage()
    message["From"] = EMAIL_FROM
    message["To"] = to
    message["Subject"] = subject
    message.set_content(body)
    with smtplib.SMTP(SMTP_HOST, SMTP_PORT, timeout=15) as server:
        server.starttls()
        if SMTP_USER:
            server.login(SMTP_USER, SMTP_PASSWORD)
        server.send_message(message)


def send_email(to: str, subject: str, body: str) -> None:
    """Greška u slanju se upisuje u log i ne ruši zahtev."""
    if not SMTP_HOST:
        line = "-" * 60
        print(
            f"\n{line}\nEMAIL NIJE POSLAT, jer je SMTP_HOST u .env fajlu prazan. Ovo bi stiglo:\n"
            f"ZA: {to}\nNASLOV: {subject}\n\n{body}\n{line}\n",
            flush=True,
        )
        return
    try:
        deliver(to, subject, body)
    except Exception:
        logger.exception("Email „%s“ nije poslat", subject)


# Token je iza znaka #, pa ga browser ne šalje serveru i ne ostaje u logovima


def verification_email(user: User) -> tuple[str, str, str]:
    token = create_token(VERIFY_EMAIL, user.id, email=user.email)
    return (
        user.email,
        "Potvrdi svoj email",
        "Zdravo!\n\nPotvrdi da je ovo tvoja email adresa:\n"
        f"{FRONTEND_URL}/potvrdi-email#token={token}\n\n"
        "Link važi 2 dana. Ako nisi ti napravio/la nalog, nemoj da otvaraš link.\n\nPronađi se",
    )


def reset_email(user: User) -> tuple[str, str, str]:
    token = create_token(RESET_PASSWORD, user.id, version=user.session_version)
    return (
        user.email,
        "Nova lozinka",
        "Zdravo!\n\nOvde možeš da postaviš novu lozinku:\n"
        f"{FRONTEND_URL}/nova-lozinka#token={token}\n\n"
        "Link važi sat vremena i može da se iskoristi jednom. "
        "Ako nisi ti ovo tražio/la, slobodno zanemari poruku.\n\nPronađi se",
    )


def password_changed_email(user: User) -> tuple[str, str, str]:
    return (
        user.email,
        "Lozinka je promenjena",
        "Zdravo!\n\nLozinka tvog naloga je upravo promenjena. Ako to nisi bio/la ti, odmah "
        f"zatraži novu na {FRONTEND_URL}/zaboravljena-lozinka\n\nPronađi se",
    )


def new_message_email(user: User, from_trainer: bool) -> tuple[str, str, str]:
    """Bez sadržaja poruke, jer u njoj može biti nešto lično."""
    page = "poruke" if from_trainer else "trener/poruke"
    return (
        user.email,
        "Imaš novu poruku",
        f"Zdravo!\n\nStigla ti je nova poruka: {FRONTEND_URL}/{page}\n\n"
        "Ova obaveštenja možeš da isključiš u podešavanjima.\n\nPronađi se",
    )


def request_received_email(trainer: User) -> tuple[str, str, str]:
    return (
        trainer.email,
        "Novi zahtev za saradnju",
        f"Zdravo!\n\nStigao ti je novi zahtev za saradnju: {FRONTEND_URL}/trener/zahtevi\n\n"
        "Ova obaveštenja možeš da isključiš u podešavanjima.\n\nPronađi se",
    )


def request_answered_email(client: User) -> tuple[str, str, str]:
    """Bez samog odgovora, da ga vidi samo onaj ko se prijavi."""
    return (
        client.email,
        "Trener je odgovorio na tvoj zahtev",
        f"Zdravo!\n\nPogledaj odgovor trenera: {FRONTEND_URL}/moji-zahtevi\n\n"
        "Ova obaveštenja možeš da isključiš u podešavanjima.\n\nPronađi se",
    )


def support_answered_email(user: User) -> tuple[str, str, str]:
    """Bez samog odgovora, da ga vidi samo onaj ko se prijavi."""
    return (
        user.email,
        "Odgovorili smo na tvoje pitanje",
        f"Zdravo!\n\nOdgovor te čeka ovde: {FRONTEND_URL}/podrska\n\n"
        "Ova obaveštenja možeš da isključiš u podešavanjima.\n\nPronađi se",
    )


def account_closed_email(user: User, reason: str) -> tuple[str, str, str]:
    contact = f" Ako misliš da je greška, piši nam na {ADMIN_EMAIL}." if ADMIN_EMAIL else ""
    return (
        user.email,
        "Tvoj nalog je zatvoren",
        f"Zdravo!\n\nZatvorili smo tvoj nalog na sajtu Pronađi se.\n\nRazlog: {reason}\n\n"
        f"Pravila su na {FRONTEND_URL}/uslovi-koriscenja.{contact}\n\nPronađi se",
    )


def account_reopened_email(user: User) -> tuple[str, str, str]:
    return (
        user.email,
        "Tvoj nalog je ponovo otvoren",
        f"Zdravo!\n\nTvoj nalog ponovo radi. Prijavi se ovde: {FRONTEND_URL}/prijava\n\n"
        "Pronađi se",
    )


def tell_admin(subject: str, body: str) -> None:
    if ADMIN_EMAIL:
        send_email(ADMIN_EMAIL, subject, body)
