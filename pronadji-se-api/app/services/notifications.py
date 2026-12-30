"""Pravljenje obaveštenja. Ne radi commit: obaveštenje se čuva zajedno sa samom izmenom."""

from sqlalchemy import func, select
from sqlalchemy.orm import Session

from app.models import (
    Collaboration,
    CollaborationRequest,
    Notification,
    NotificationSettings,
    TrainerCertificate,
    TrainerProfile,
    User,
)


def full_name(user: User) -> str:
    return f"{user.first_name} {user.last_name}".strip()


def trainer_user(db: Session, trainer_id: int) -> User:
    return db.scalars(
        select(User)
        .join(TrainerProfile, TrainerProfile.user_id == User.id)
        .where(TrainerProfile.id == trainer_id)
    ).one()


def _notify(db: Session, user_id: int, kind: str, title: str, link: str) -> None:
    """Ako isto obaveštenje već čeka nepročitano, samo ga osvežava, da ih se ne nagomila."""
    waiting = db.scalar(
        select(Notification)
        .where(
            Notification.user_id == user_id,
            Notification.type == kind,
            Notification.title == title,
            Notification.link == link,
            Notification.read_at.is_(None),
        )
        .limit(1)
    )
    if waiting:
        waiting.created_at = func.now()
    else:
        db.add(Notification(user_id=user_id, type=kind, title=title, link=link))


def wants_request_email(db: Session, user: User) -> bool:
    """Obaveštenje na sajtu stiže uvek, a email samo ako ga korisnik nije isključio."""
    settings = db.get(NotificationSettings, user.id)
    return user.email_verified_at is not None and (settings is None or settings.request_status)


def request_received(db: Session, request: CollaborationRequest, client: User) -> None:
    trainer = trainer_user(db, request.trainer_id)
    title = f"Novi zahtev za saradnju: {full_name(client)}"
    _notify(db, trainer.id, "novi_zahtev", title, f"/trener/zahtevi/{request.id}")


def request_answered(db: Session, request: CollaborationRequest, accepted: bool) -> None:
    name = full_name(trainer_user(db, request.trainer_id))
    kind, text = (
        ("zahtev_prihvacen", "Zahtev je prihvaćen")
        if accepted
        else ("zahtev_odbijen", "Zahtev je odbijen")
    )
    _notify(db, request.client_id, kind, f"{text}: {name}", "/moj-plan/trener")


def collaboration_ended(db: Session, collaboration: Collaboration, ended_by: User) -> None:
    """Obaveštava drugu stranu."""
    title = f"Saradnja je završena: {full_name(ended_by)}"
    if ended_by.id == collaboration.client_id:
        trainer = trainer_user(db, collaboration.trainer_id)
        _notify(db, trainer.id, "saradnja_zavrsena", title, "/trener/bivsi-klijenti")
    else:
        _notify(db, collaboration.client_id, "saradnja_zavrsena", title, "/moj-plan/trener")


def tell_client(
    db: Session,
    client_id: int,
    trainer: User,
    kind: str,
    text: str,
    link: str = "/moj-plan/kalendar",
) -> None:
    _notify(db, client_id, kind, f"{text}: {full_name(trainer)}", link)


def tell_trainer(db: Session, client: User, kind: str, text: str) -> None:
    """Javlja treneru samo ako klijent trenutno ima aktivnu saradnju."""
    collaboration = db.scalar(
        select(Collaboration).where(
            Collaboration.client_id == client.id, Collaboration.ended_at.is_(None)
        )
    )
    if collaboration is not None:
        trainer = trainer_user(db, collaboration.trainer_id)
        link = f"/trener/klijenti/{collaboration.id}"
        _notify(db, trainer.id, kind, f"{text}: {full_name(client)}", link)


def review_published(db: Session, trainer_id: int) -> None:
    trainer = trainer_user(db, trainer_id)
    _notify(db, trainer.id, "novi_utisak", "Objavljen je novi utisak o tebi", "/trener/utisci")


def certificate_reviewed(db: Session, certificate: TrainerCertificate, approved: bool) -> None:
    trainer = trainer_user(db, certificate.trainer_id)
    result = "Diploma je proverena" if approved else "Diploma nije odobrena"
    _notify(db, trainer.id, "diploma", f"{result}: {certificate.title}", "/trener/profil")


def support_answered(db: Session, user_id: int) -> None:
    _notify(db, user_id, "odgovor_tima", "Tim Pronađi se je odgovorio na tvoje pitanje", "/podrska")


def goal_warning(db: Session, user_id: int, text: str) -> None:
    _notify(db, user_id, "upozorenje_cilj", text, "/moj-profil/ciljevi")


def account_deleted(db: Session, user_id: int, is_trainer: bool) -> None:
    title = "Saradnja je završena jer je druga strana obrisala nalog"
    link = "/trener/obavestenja" if is_trainer else "/obavestenja"
    _notify(db, user_id, "saradnja_zavrsena", title, link)
