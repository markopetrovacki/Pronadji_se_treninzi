"""Izmišljeni treneri, klijenti, objave i parkovi za probu na tvom računaru. Na pravom sajtu ova skripta ne radi.

    python -m app.seed_demo             dodaje 10 trenera
    python -m app.seed_demo prihvati    treneri prihvataju zahteve koji čekaju
    python -m app.seed_demo odbij       treneri odbijaju zahteve koji čekaju
    python -m app.seed_demo utisci      objavljuje utiske o ovim trenerima
    python -m app.seed_demo klijenti trener@email.com
                                        tvom trenerskom nalogu dodaje 5 klijenata i 3 zahteva
    python -m app.seed_demo objave      dodaje 25 primera objava na blog
    python -m app.seed_demo parkovi     dodaje 8 primera parkova
    python -m app.seed_demo obrisi      briše sve izmišljene naloge, objave i parkove
"""

import sys
from datetime import date, datetime, time, timedelta
from decimal import Decimal

from fastapi import HTTPException
from sqlalchemy import delete, func, or_, select, update

from app.config import IS_PRODUCTION
from app.database import IS_LOCAL_DATABASE, SessionLocal
from app.demo_content import add_parks, add_posts, remove_content
from app.models import (
    Appointment,
    AppointmentStatus,
    BodyMeasurement,
    City,
    Collaboration,
    CollaborationRequest,
    ConsentType,
    Conversation,
    Message,
    Plan,
    RequestStatus,
    ReviewStatus,
    SharingScope,
    Specialty,
    TrainerCertificate,
    TrainerNote,
    TrainerProfile,
    TrainerReview,
    TrainerSpecialty,
    TrainerWorkingHours,
    User,
    WorkoutTemplate,
)
from app.schemas.extras import GoalCreate
from app.schemas.plans import WorkoutCreate, WorkoutFinish
from app.services import plans
from app.services.accounts import create_user
from app.services.collaborations import accept_request, reject_request
from app.services.consents import grant_consent
from app.services.goals import create_goal
from app.services.sharing import set_scopes

# Ova adresa ne postoji, pa se po njoj zna koji su nalozi izmišljeni
EMAIL = "demo-trener-{}@example.com"
CLIENT_EMAIL = "demo-klijent-{}@example.com"

# ime, prezime, grad, oblasti, godine iskustva, uživo, online, dostupnost, najviše klijenata, diploma
TRAINERS = [
    ("Milica", "Jovanović", "Beograd", ["Snaga", "Početnici"], 7, True, False, "open", 10, True),
    ("Nikola", "Petrović", "Novi Sad", ["Trčanje", "Funkcionalni trening"], 5, True, True, "limited", 5, True),
    ("Ana", "Kostić", "Niš", ["Street workout", "Mobilnost"], 6, True, False, "open", None, True),
    ("Marko", "Ilić", "Kragujevac", ["Mišićna masa", "Snaga"], 9, True, False, "open", 12, True),
    ("Jelena", "Nikolić", None, ["Kućni trening", "Mršavljenje", "Početnici"], 4, False, True, "open", 20, True),
    ("Stefan", "Đorđević", "Beograd", ["Snaga", "Mišićna masa"], 11, True, True, "full", 8, True),
    ("Ivana", "Pavlović", "Subotica", ["Kućni trening", "Mobilnost", "Početnici"], 3, True, False, "open", None, False),
    ("Luka", "Stojanović", "Čačak", ["Street workout", "Snaga", "Početnici"], 2, True, False, "open", 6, False),
    ("Teodora", "Marković", "Novi Sad", ["Trčanje", "Mršavljenje"], 8, True, True, "limited", 10, True),
    ("Vuk", "Simić", "Užice", ["Rekreativci", "Trčanje"], 1, True, True, "open", None, False),
]  # fmt: skip
BIO = (
    "Ovo je izmišljen profil za probu sajta.\n\n"
    "Krećemo polako: prvo tehnika, pa tek onda veće težine. Plan pravimo zajedno i menjamo ga "
    "prema tome kako napreduješ."
)


def demo_users():
    return select(User.id).where(User.email.like(EMAIL.format("%")))


def demo_trainers():
    return select(TrainerProfile.id).where(TrainerProfile.user_id.in_(demo_users()))


def add(db) -> str:
    cities = {c.name: c.id for c in db.scalars(select(City))}
    specialties = {s.name: s.id for s in db.scalars(select(Specialty))}
    if not cities or not specialties:
        sys.exit("Prvo pokreni: python -m app.seed")
    added = 0
    for number, row in enumerate(TRAINERS, start=1):
        first, last, city, areas, years, in_person, online, availability, places, diploma = row
        email = EMAIL.format(number)
        if db.scalar(select(User.id).where(User.email == email)):
            continue
        # Bez lozinke, pa niko ne može da se prijavi na ove naloge
        user = create_user(
            db, email=email, first_name=first, last_name=last, email_verified=True
        )
        trainer = TrainerProfile(
            user_id=user.id,
            headline=f"{areas[0]}: jasan plan i podrška od prvog treninga.",
            bio=BIO,
            city_id=cities.get(city),
            workplace=f"Teretana Primer, {city}" if in_person else None,
            training_since=date.today().year - years,
            works_in_person=in_person,
            works_online=online,
            availability=availability,
            max_clients=places,
            contact_email=email,
            is_published=True,
        )
        db.add(trainer)
        db.flush()
        db.add_all(TrainerSpecialty(trainer_id=trainer.id, specialty_id=specialties[a]) for a in areas)
        for weekday in range(1, 7):
            start, end = (8, 16) if weekday % 2 else (12, 20)
            db.add(
                TrainerWorkingHours(
                    trainer_id=trainer.id,
                    weekday=weekday,
                    starts_at=time(9 if weekday == 6 else start),
                    ends_at=time(13 if weekday == 6 else end, 30 if weekday == 5 else 0),
                )
            )
        if diploma:
            db.add(
                TrainerCertificate(
                    trainer_id=trainer.id,
                    title="Licenca za personalnog trenera (primer)",
                    issuer="Izmišljena akademija",
                    year=date.today().year - years,
                    status=ReviewStatus.approved,
                )
            )
        added += 1
    db.commit()
    return f"Dodato trenera: {added}."


def answer(db, accept: bool) -> str:
    waiting = db.execute(
        select(CollaborationRequest.id, CollaborationRequest.trainer_id).where(
            CollaborationRequest.trainer_id.in_(demo_trainers()),
            CollaborationRequest.status == RequestStatus.pending,
        )
    ).all()
    done = 0
    for request_id, trainer_id in waiting:
        db.execute(
            update(CollaborationRequest)
            .where(CollaborationRequest.id == request_id, CollaborationRequest.seen_at.is_(None))
            .values(seen_at=func.now())
        )
        trainer = db.get_one(TrainerProfile, trainer_id)
        try:
            if accept:
                collaboration = accept_request(db, trainer, request_id)
                _write(db, collaboration, trainer.user_id, "Zdravo! Drago mi je što krećemo zajedno.")
            else:
                reject_request(
                    db, trainer, request_id, "Hvala na zahtevu. Trenutno nemam slobodnih termina."
                )
            done += 1
        except HTTPException as problem:
            # Na primer: korisnik je u međuvremenu dobio drugog trenera
            db.rollback()
            print(f"Zahtev {request_id}: {problem.detail}")
    return f"Odgovoreno na zahteva: {done}."


def publish_reviews(db) -> str:
    ids = select(Collaboration.id).where(Collaboration.trainer_id.in_(demo_trainers()))
    result = db.execute(
        update(TrainerReview)
        .where(TrainerReview.collaboration_id.in_(ids), TrainerReview.status == ReviewStatus.pending)
        .values(status=ReviewStatus.approved)
        .execution_options(synchronize_session=False)
    )
    db.commit()
    return f"Objavljeno utisaka: {result.rowcount}."


# ime, prezime, cilj, iskustvo, dana nedeljno, masa na početku, sada, cilj, visina,
# pre koliko dana je bio poslednji trening, da li ima budućih treninga
CLIENTS = [
    ("Nikola", "Jovanović", "muscle_gain", "intermediate", 3, 74, "81.2", 84, 183, 1, True),
    ("Ana", "Petrović", "endurance", "beginner", 3, 68, "64.5", 62, 170, 2, True),
    ("Luka", "Marković", "weight_loss", "intermediate", 4, 102, "95", 88, 186, 3, True),
    ("Maja", "Tomić", "weight_loss", "beginner", 2, 81, "78.5", 70, 168, 13, True),
    ("Petar", "Savić", "strength", "beginner", 2, 77, "78", 80, 180, 16, False),
]
# ime, prezime, cilj, iskustvo, dana nedeljno, način rada, termini, poruka
REQUESTS = [
    ("Jovana", "Stanković", "weight_loss", "beginner", 3, "in_person", "Radnim danima posle 17 h",
     "Zdravo, želim da izgubim 8 kg do leta i potreban mi je plan treninga uz tvoju podršku."),
    ("Stefan", "Ilić", "strength", "intermediate", 4, "online", None,
     "Treniram dve godine sam, ali sam stao sa napretkom. Želim individualni plan i praćenje."),
    ("Teodora", "Pavlović", "race", "intermediate", 2, "in_person", "Vikendom pre podne",
     "Spremam se za polumaraton u aprilu i treba mi kondicioni trening dva puta nedeljno."),
]  # fmt: skip


def add_clients(db, email: str) -> str:
    trainer = db.scalar(
        select(TrainerProfile)
        .join(User, User.id == TrainerProfile.user_id)
        .where(func.lower(User.email) == email.strip().lower())
    )
    if trainer is None:
        sys.exit("Trener sa tom adresom ne postoji. Prvo se registruj kao trener.")
    templates = db.scalars(
        select(WorkoutTemplate).where(WorkoutTemplate.owner_id.is_(None)).order_by(WorkoutTemplate.id)
    ).all()
    if not templates:
        sys.exit("Prvo pokreni: python -m app.seed_exercises")
    if db.scalar(select(User.id).where(User.email.like(CLIENT_EMAIL.format("%"))).limit(1)):
        sys.exit("Izmišljeni klijenti već postoje. Prvo pokreni: python -m app.seed_demo obrisi")

    for number, row in enumerate(CLIENTS, start=1):
        _add_client(db, trainer, number, row, [t.id for t in templates[:3]])
    for number, row in enumerate(REQUESTS, start=len(CLIENTS) + 1):
        first, last, goal, experience, days, mode, times, message = row
        client = _new_client(db, number, first, last)
        db.add(
            CollaborationRequest(
                client_id=client.id, trainer_id=trainer.id, message=message, goal=goal,
                experience=experience, days_per_week=days, mode=mode, available_times=times,
                created_at=func.now() - timedelta(days=number - len(CLIENTS)),
            )
        )  # fmt: skip
    db.commit()
    return f"Dodato klijenata: {len(CLIENTS)}, zahteva: {len(REQUESTS)}."


def _new_client(db, number: int, first: str, last: str) -> User:
    return create_user(
        db,
        email=CLIENT_EMAIL.format(number),
        first_name=first,
        last_name=last,
        email_verified=True,
    )


def _add_client(db, trainer: TrainerProfile, number: int, row: tuple, templates: list[int]) -> None:
    first, last, goal, experience, days, start, now, target, height, last_ago, has_next = row
    today = plans.today()
    client = _new_client(db, number, first, last)
    client.profile.goal = goal
    client.profile.experience = experience
    client.profile.days_per_week = days
    client.profile.height_cm = Decimal(height)
    client.profile.place = "gym"
    grant_consent(db, client.id, ConsentType.body_data)
    request = CollaborationRequest(
        client_id=client.id, trainer_id=trainer.id, message="Zdravo, želim da treniramo zajedno.",
        goal=goal, experience=experience, days_per_week=days, mode="in_person",
        status=RequestStatus.accepted, responded_at=func.now(), seen_at=func.now(),
        injuries="Povremeno me boli levo koleno." if number == 1 else None,
    )  # fmt: skip
    db.add(request)
    db.flush()
    set_scopes(db, request.id, set(SharingScope) - {SharingScope.phone})
    collaboration = Collaboration(
        request_id=request.id, client_id=client.id, trainer_id=trainer.id,
        started_at=func.now() - timedelta(days=90),
    )  # fmt: skip
    db.add(collaboration)
    db.flush()

    for step in range(4):
        weight = Decimal(start) + (Decimal(now) - Decimal(start)) * step / 3
        db.add(
            BodyMeasurement(
                user_id=client.id,
                entered_by=trainer.user_id if step % 2 == 0 else client.id,
                measured_on=today - timedelta(days=(3 - step) * 28 + 2),
                weight_kg=round(weight, 1),
                body_fat_kg=round(weight * Decimal("0.18"), 1),
                muscle_mass_kg=round(weight * Decimal("0.44"), 1),
                waist_cm=Decimal(84 - step),
            )
        )
    plan = Plan(
        user_id=client.id, created_by=trainer.user_id, name="Zajednički plan", goal=goal, status="active",
        starts_on=today - timedelta(days=56), ends_on=today + timedelta(days=56),
    )  # fmt: skip
    db.add(plan)
    db.flush()
    db.add(TrainerNote(collaboration_id=collaboration.id, body="Više voli jutarnje termine."))
    db.commit()
    create_goal(
        db,
        client,
        GoalCreate(
            title="Ciljna masa", metric="weight_kg", start_value=Decimal(start), target_value=target
        ),
    )

    access = plans.PlanAccess(owner=client, actor=client)
    gap = 7 // days
    offsets = [-last_ago - gap * i for i in range(12) if last_ago + gap * i <= 56]
    if has_next:
        offsets += [gap * i for i in range(1, 7)]
    for position, offset in enumerate(sorted(offsets)):
        workout = plans.create_workout(
            db,
            access,
            WorkoutCreate(
                plan_id=plan.id,
                scheduled_on=today + timedelta(days=offset),
                template_id=templates[position % len(templates)],
            ),
        )
        if offset < 0:
            plans.finish_workout(db, access, workout.id, WorkoutFinish(as_planned=True))
    _add_appointments(db, trainer, collaboration, number, last_ago, has_next)
    if number <= 3:
        _write(db, collaboration, client.id, "Zdravo!", "Da li možemo sledeći put pola sata kasnije?")


def _write(db, collaboration: Collaboration, sender_id: int, *texts: str) -> None:
    """Otvara razgovor i u njega upisuje poruke jedne osobe."""
    conversation = Conversation(
        client_id=collaboration.client_id, trainer_id=collaboration.trainer_id
    )
    db.add(conversation)
    db.flush()
    db.add_all(Message(conversation_id=conversation.id, sender_id=sender_id, body=t) for t in texts)
    db.commit()


def _add_appointments(db, trainer, collaboration, number: int, last_ago: int, has_next: bool) -> None:
    """Prošli termini su održani, a budući čekaju potvrdu ili su potvrđeni."""
    offsets = [-last_ago - 7 * week for week in range(6)] + ([number, number + 7] if has_next else [])
    for offset in offsets:
        day = plans.today() + timedelta(days=offset)
        starts = datetime.combine(day, time(8 + number * 2 - 1), tzinfo=plans.TIMEZONE)
        ends = starts + timedelta(minutes=60)
        busy = db.scalar(
            select(Appointment.id)
            .join(Collaboration, Collaboration.id == Appointment.collaboration_id)
            .where(
                Collaboration.trainer_id == trainer.id,
                Appointment.starts_at < ends,
                Appointment.ends_at > starts,
            )
            .limit(1)
        )
        if busy:
            continue
        if offset < 0:
            status = AppointmentStatus.done
        else:
            status = AppointmentStatus.pending if number % 2 else AppointmentStatus.confirmed
        db.add(
            Appointment(
                collaboration_id=collaboration.id, starts_at=starts, ends_at=ends, status=status,
                location="Teretana Primer, sala 2", focus="Noge i stabilnost trupa",
            )
        )  # fmt: skip
    db.commit()


def remove(db) -> str:
    result = db.execute(
        delete(User)
        .where(or_(*(User.email.like(e.format("%")) for e in (EMAIL, CLIENT_EMAIL))))
        .execution_options(synchronize_session=False)
    )
    db.commit()
    return f"Obrisano izmišljenih naloga: {result.rowcount}. {remove_content(db)}"


ACTIONS = {
    "": add,
    "prihvati": lambda db: answer(db, accept=True),
    "odbij": lambda db: answer(db, accept=False),
    "utisci": publish_reviews,
    "objave": lambda db: add_posts(db, db.scalars(demo_users().order_by(User.id)).all()),
    "parkovi": add_parks,
    "obrisi": remove,
}


def main() -> None:
    if IS_PRODUCTION or not IS_LOCAL_DATABASE:
        sys.exit("Ovo su izmišljeni podaci i ne smeju na pravi sajt.")
    name, *rest = sys.argv[1:] or [""]
    if name == "klijenti" and len(rest) == 1:
        with SessionLocal() as db:
            print(add_clients(db, rest[0]))
        return
    action = ACTIONS.get(name) if not rest else None
    if action is None:
        sys.exit(__doc__)
    with SessionLocal() as db:
        print(action(db))


if __name__ == "__main__":
    main()
