"""Test nalozi sa lozinkom i punim podacima, za probu sajta na tvom računaru. Na pravom sajtu ne radi.

    python -m app.seed_test            pravi test naloge
    python -m app.seed_test ponovo     briše ih i pravi iznova, sa svežim datumima
    python -m app.seed_test obrisi     briše test naloge i sve što je vezano za njih

Lozinka je za sve naloge ista: Test1234!

LIČNI PROFIL
    test-korisnik@example.com    Nemanja: 8 merenja, ciljevi, plan, treninzi, termini, poruke

TRENER
    test-trener@example.com      Jelena: 7 klijenata, 2 bivša, 4 zahteva, 4 utiska

ADMINISTRATOR I AUTOR
    test-admin@example.com       admin deo (/admin): utisak, diploma, 3 parka, 2 pitanja i 2 predloga čekaju
    test-autor@example.com       nije administrator, ali sme da piše objave

KLIJENTI (prvi klijent je Nemanja)
    test-ana@example.com         trčanje, trening upravo traje, ima upisanu povredu
    test-stefan@example.com      „treba pažnju“: ne trenira 12 dana, poslednji termin čeka da se označi
    test-milica@example.com      deli samo masu i visinu
    test-dusan@example.com       ne deli ništa i nema saglasnost za telesne podatke
    test-ivana@example.com       „treba pažnju“: nema ništa zakazano, poslednje merenje pre 90 dana
    test-filip@example.com       nov klijent, bez plana, merenja i poruka

OSTALI
    test-katarina@example.com    bivši klijent, trener je blokirao razgovor
    test-ognjen@example.com      bivši klijent sa utiskom
    test-tamara@example.com      poslala zahtev, trener ga još nije otvorio
    test-vladimir@example.com    poslao zahtev, trener ga je otvorio
    test-sofija@example.com      zahtev joj je odbijen
    test-relja@example.com       povukao je zahtev
    test-novi@example.com        potpuno prazan nalog, email nije potvrđen
    test-trener2@example.com     Bojan: bivši trener ličnog profila, popunjen

Jelena prima najviše 8 klijenata, pa jedan zahtev može da prihvati, a drugi vraća poruku da je popunjeno.
"""

import sys
from datetime import date, datetime, time, timedelta
from decimal import Decimal

from sqlalchemy import delete, select

from app.config import IS_PRODUCTION
from app.database import IS_LOCAL_DATABASE, SessionLocal
from app.models import (
    Appointment,
    BodyMeasurement,
    City,
    Collaboration,
    CollaborationRequest,
    ConsentType,
    Conversation,
    Equipment,
    Exercise,
    Feedback,
    Goal,
    Message,
    Notification,
    Park,
    ParkEquipment,
    Plan,
    PlanChange,
    Post,
    PostStatus,
    SavedPost,
    SharingPermission,
    Specialty,
    TemplateExercise,
    TemplateSet,
    TrainerCertificate,
    TrainerNote,
    TrainerProfile,
    TrainerReview,
    TrainerSpecialty,
    TrainerWorkingHours,
    User,
    Workout,
    WorkoutSet,
    WorkoutTemplate,
)
from app.security import hash_password
from app.services import plans
from app.services.accounts import create_user
from app.services.accounts_delete import delete_account
from app.services.consents import grant_consent

PASSWORD = "Test1234!"
EMAIL = "test-{}@example.com"
# Treneri su na kraju: vežbe koje su dodali brišu se tek kad nema klijenata koji ih koriste
KEYS = [
    "korisnik", "ana", "stefan", "milica", "dusan", "ivana", "filip", "katarina", "ognjen",
    "tamara", "vladimir", "sofija", "relja", "novi", "autor", "admin", "trener2", "trener",
]  # fmt: skip

BODY = {"weight_height", "body_composition", "measurements"}
ALL = BODY | {"phone"}
SET_FIELDS = plans.SET_FIELDS


def ago(days: float, hour: int = 12, minute: int = 0) -> datetime:
    """Trenutak pre toliko dana, a nikad u budućnosti."""
    day = plans.today() - timedelta(days=days)
    moment = datetime.combine(day, time(hour, minute), tzinfo=plans.TIMEZONE)
    return min(moment, datetime.now(plans.TIMEZONE) - timedelta(minutes=5))


# ---------- NALOZI ----------


def add_user(db, key, first, last, password_hash, *, days=200, verified=True, city=None, **profile):
    user = create_user(
        db, email=EMAIL.format(key), first_name=first, last_name=last,
        password_hash=password_hash, email_verified=verified,
    )  # fmt: skip
    user.created_at = ago(days)
    if city:
        user.profile.city_id = db.scalar(select(City.id).where(City.name == city))
    for name, value in profile.items():
        setattr(user.profile, name, value)
    db.flush()
    return user


def add_trainer(db, user, areas, certificates, **fields):
    trainer = TrainerProfile(
        user_id=user.id, city_id=user.profile.city_id, contact_email=user.email,
        is_published=True, created_at=user.created_at, **fields,
    )  # fmt: skip
    db.add(trainer)
    db.flush()
    ids = db.scalars(select(Specialty.id).where(Specialty.name.in_(areas)))
    db.add_all(TrainerSpecialty(trainer_id=trainer.id, specialty_id=i) for i in ids)
    for weekday in range(1, 7):
        start, end = (9, 14) if weekday == 6 else (8, 20)
        db.add(
            TrainerWorkingHours(
                trainer_id=trainer.id, weekday=weekday, starts_at=time(start), ends_at=time(end)
            )
        )
    for title, issuer, year, status in certificates:
        db.add(
            TrainerCertificate(
                trainer_id=trainer.id, title=title, issuer=issuer, year=year, status=status
            )
        )
    return trainer


# ---------- SARADNJA ----------


def add_request(db, client, trainer, days, message, status="pending", *, share=(), mode="in_person",
                seen=True, reply=None, injuries=None, times=None, goal="weight_loss",
                experience="beginner", per_week=3):  # fmt: skip
    answered = status != "pending"
    request = CollaborationRequest(
        client_id=client.id, trainer_id=trainer.id, message=message, status=status, mode=mode,
        goal=client.profile.goal or goal, experience=client.profile.experience or experience,
        days_per_week=client.profile.days_per_week or per_week, available_times=times,
        injuries=injuries, trainer_reply=reply, created_at=ago(days, 9),
        seen_at=ago(days, 11) if seen else None, responded_at=ago(days, 12) if answered else None,
    )  # fmt: skip
    db.add(request)
    db.flush()
    db.add_all(
        SharingPermission(request_id=request.id, scope=scope, granted_at=ago(days, 9))
        for scope in sorted(share)
    )
    return request


def add_collaboration(db, client, trainer, days, *, share=ALL, ended=None, ended_by=None,
                      count=False, notes=(), review=None, message=None, **request):  # fmt: skip
    """days = pre koliko dana je počela, ended = pre koliko dana je završena."""
    sent = add_request(
        db, client, trainer, days, message or "Zdravo, želim da treniramo zajedno.", "accepted",
        share=share, **request,
    )  # fmt: skip
    item = Collaboration(
        request_id=sent.id, client_id=client.id, trainer_id=trainer.id, started_at=ago(days, 12),
        ended_at=ago(ended, 12) if ended is not None else None,
        ended_by=ended_by.id if ended_by else None, count_weight_loss=count,
    )  # fmt: skip
    db.add(item)
    db.flush()
    for days_ago, body in notes:
        db.add(TrainerNote(collaboration_id=item.id, body=body, created_at=ago(days_ago, 19)))
        db.flush()
    if review:
        rating, body, status, days_ago = review
        db.add(
            TrainerReview(
                collaboration_id=item.id, rating=rating, body=body, status=status,
                created_at=ago(days_ago, 20),
            )
        )  # fmt: skip
    return item


def add_appointments(db, collaboration, hour, rows, place="Teretana Primer, sala 2"):
    """rows: (za koliko dana, status, šta se radi). Svaki klijent ima svoj sat, pa nema preklapanja."""
    for offset, status, focus in rows:
        start = datetime.combine(
            plans.today() + timedelta(days=offset), time(hour), tzinfo=plans.TIMEZONE
        )
        db.add(
            Appointment(
                collaboration_id=collaboration.id, starts_at=start, status=status, focus=focus,
                ends_at=start + timedelta(minutes=60), location=place,
            )
        )  # fmt: skip


# ---------- MERENJA ----------


def add_measurements(db, user, days, weight, fat, muscle, waist, *, full=True, trainer=None):
    """Od prve do poslednje vrednosti ravnomerno. fat i muscle su procenti (početak, kraj).

    Uz trenera, svako drugo merenje je upisao trener, a ono pre poslednjeg korisnik je menjao.
    """
    grant_consent(db, user.id, ConsentType.body_data)
    male = user.profile.figure == "male"
    base = {"shoulders_cm": 122, "chest_cm": 104, "hips_cm": 102, "left_arm_cm": 36, "right_arm_cm": 36.5,
            "left_thigh_cm": 60, "right_thigh_cm": 60.5, "calf_cm": 39}  # fmt: skip
    if not male:
        base = {"shoulders_cm": 104, "chest_cm": 93, "hips_cm": 101, "left_arm_cm": 29, "right_arm_cm": 29.3,
                "left_thigh_cm": 58, "right_thigh_cm": 58.4, "calf_cm": 36.5}  # fmt: skip
    last = max(len(days) - 1, 1)
    for step, day in enumerate(days):
        def value(pair, digits=1):
            exact = pair[0] + (pair[1] - pair[0]) * step / last
            return round(Decimal(str(exact)), digits)  # noqa: B023

        kg = value(weight)
        fat_kg = round(kg * value(fat) / 100, 1)
        lean = kg - fat_kg
        row = BodyMeasurement(
            user_id=user.id, entered_by=user.id, measured_on=plans.today() - timedelta(days=day),
            weight_kg=kg, created_at=ago(day, 8),
        )  # fmt: skip
        if full:
            row.source = "scale" if step % 3 == 2 else "manual"
            row.body_fat_kg = fat_kg
            row.muscle_mass_kg = round(kg * value(muscle) / 100, 1)
            row.body_water_kg = round(lean * Decimal("0.73"), 1)
            row.protein_kg = round(lean * Decimal("0.2"), 1)
            row.bone_mineral_kg = round(lean * Decimal("0.05"), 2)
            row.visceral_fat_level = round(value(fat) / 3)
            row.body_score = round(100 - value(fat))
            row.waist_cm = value(waist)
            change = value((0, (weight[1] - weight[0]) * 0.3))
            for name, size in base.items():
                limb = "arm" in name or "calf" in name or "shoulders" in name
                setattr(row, name, Decimal(str(size)) + (0 if limb else change))
        if trainer and step % 2 == 1:
            row.entered_by = trainer.id
        if trainer and step == len(days) - 2:
            row.updated_by, row.updated_at = user.id, ago(max(day - 1, 0), 18)
        db.add(row)
        db.flush()


# ---------- TRENINZI ----------


def add_template(db, owner, exercises, name, kind, place, minutes, items, note=None):
    """items: (vežba, broj serija, vrednosti jedne serije, pauza u sekundama)."""
    template = WorkoutTemplate(
        owner_id=owner.id, name=name, type=kind, place=place, duration_min=minutes, note=note,
        exercises=[
            TemplateExercise(
                exercise=exercises[exercise], position=position, rest_seconds=rest,
                sets=[TemplateSet(set_number=n, **values) for n in range(1, count + 1)],
            )
            for position, (exercise, count, values, rest) in enumerate(items, start=1)
        ],
    )  # fmt: skip
    db.add(template)
    db.flush()
    return template


def add_plan(db, owner, author, name, starts, ends, status="active"):
    """starts i ends: pomeraj u danima od danas."""
    plan = Plan(
        user_id=owner.id, created_by=author.id, name=name, goal=owner.profile.goal, status=status,
        starts_on=plans.today() + timedelta(days=starts),
        ends_on=plans.today() + timedelta(days=ends), created_at=ago(max(-starts, 0), 13),
    )  # fmt: skip
    db.add(plan)
    db.flush()
    add_change(db, plan, author, "plan_napravljen", {"name": name}, max(-starts, 0))
    return plan


def add_change(db, plan, author, action, details, days, workout=None):
    db.add(
        PlanChange(
            plan_id=plan.id, workout_id=workout.id if workout else None, changed_by=author.id,
            action=action, details=details, created_at=ago(days, 14),
        )
    )  # fmt: skip
    db.flush()


def add_workout(db, owner, author, template, offset, plan=None, *, result="planned", at=None,
                feeling=None, note=None, lighter=0):  # fmt: skip
    """result: planned, done, partial, in_progress. Prošao dan sa „planned“ sajt prikazuje kao propušten.

    lighter: za koliko kg su bile lakše serije, da se u istoriji vidi napredak.
    """
    access = plans.PlanAccess(owner=owner, actor=author)
    workout = Workout(
        user_id=owner.id, plan_id=plan.id if plan else None, status=result, scheduled_time=at,
        scheduled_on=plans.today() + timedelta(days=offset),
        **plans.from_template(db, access, template.id),
    )  # fmt: skip
    rows = [row for item in workout.exercises for row in item.sets]
    for row in rows:
        if row.planned_weight_kg and lighter:
            row.planned_weight_kg = max(row.planned_weight_kg - Decimal(str(lighter)), Decimal("2.5"))
    db.add(workout)
    db.flush()
    if result == "planned":
        return workout

    minutes = workout.duration_min or 45
    if result == "in_progress":
        workout.started_at = datetime.now(plans.TIMEZONE) - timedelta(minutes=15)
        count = 1
    else:
        start = at or time(18)
        finished = ago(-offset, start.hour, start.minute) + timedelta(minutes=minutes)
        workout.finished_at = min(finished, datetime.now(plans.TIMEZONE))
        workout.started_at = workout.finished_at - timedelta(minutes=minutes)
        workout.feeling, workout.user_note = feeling, note
        count = len(rows) if result == "done" else max(len(rows) // 2, 1)
    for number, row in enumerate(rows[:count]):
        for name in SET_FIELDS:
            setattr(row, f"done_{name}", getattr(row, f"planned_{name}"))
        # Ponegde poslednja serija ima ponavljanje manje, da se planirano i urađeno razlikuju
        if feeling == "hard" and row.done_reps and row.done_reps > 2 and number % 3 == 2:
            row.done_reps -= 1
        row.done_at = workout.started_at + timedelta(minutes=minutes * number / len(rows))
    db.flush()
    return workout


def add_history(db, owner, author, templates, plan, offsets, *, special=None, at=time(18)):
    """Prošli dani su urađeni, a budući planirani. special menja pojedine dane: {pomeraj: {...}}."""
    feelings = ("right", "easy", "right", "hard")
    made = {}
    for position, offset in enumerate(sorted(offsets)):
        options = {"result": "planned", "at": at}
        if offset < 0:
            options |= {"result": "done", "feeling": feelings[position % 4]}
            options["lighter"] = min(-offset // 14, 4) * 2.5
        options |= (special or {}).get(offset, {})
        template = templates[position % len(templates)]
        made[offset] = add_workout(db, owner, author, template, offset, plan, **options)
    return made


def add_goal(db, user, title, metric, start, target, *, due=None, status="active", exercise=None,
             days=60):  # fmt: skip
    db.add(
        Goal(
            user_id=user.id, title=title, metric=metric, start_value=Decimal(str(start)),
            target_value=Decimal(str(target)), exercise_id=exercise.id if exercise else None,
            due_on=plans.today() + timedelta(days=due) if due is not None else None, status=status,
            achieved_at=ago(20) if status == "achieved" else None, created_at=ago(days),
        )
    )  # fmt: skip
    db.flush()


# ---------- PORUKE I OBAVEŠTENJA ----------


def add_chat(db, client, trainer, rows, *, unread=0, **fields):
    """rows: (ko, pre koliko dana, sat, tekst), od najstarije. Poslednjih `unread` nije pročitano."""
    chat = Conversation(
        client_id=client.id, trainer_id=trainer.id, created_at=ago(rows[0][1], 8), **fields
    )
    db.add(chat)
    db.flush()
    for number, (who, days, hour, body) in enumerate(rows):
        sent = ago(days, hour, number)
        read = number < len(rows) - unread
        db.add(
            Message(
                conversation_id=chat.id, body=body, created_at=sent,
                sender_id=client.id if who == "k" else trainer.user_id,
                read_at=sent + timedelta(minutes=4) if read else None,
            )
        )  # fmt: skip
        db.flush()


def add_question(db, user, rows):
    """Razgovor sa timom sajta. Pitanja posle poslednjeg odgovora tima su nepročitana."""
    chat = Conversation(client_id=user.id, kind="support", created_at=ago(rows[0][1], 8))
    db.add(chat)
    db.flush()
    answered = max((number for number, row in enumerate(rows) if row[0] == "t"), default=-1)
    for number, (who, days, hour, body) in enumerate(rows):
        sent = ago(days, hour, number)
        db.add(
            Message(
                conversation_id=chat.id, body=body, created_at=sent,
                sender_id=user.id if who == "k" else None,
                read_at=sent + timedelta(minutes=9) if number <= answered else None,
            )
        )  # fmt: skip
        db.flush()


def notify(db, user, rows):
    """rows: (vrsta, naslov, link, pre koliko dana, da li je pročitano)."""
    for number, (kind, title, link, days, read) in enumerate(rows):
        created = ago(days, 10, number)
        db.add(
            Notification(
                user_id=user.id, type=kind, title=title, link=link, created_at=created,
                read_at=created + timedelta(minutes=30) if read else None,
            )
        )  # fmt: skip


# ---------- SVE ZAJEDNO ----------


def add(db) -> str:
    emails = [EMAIL.format(key) for key in KEYS]
    if db.scalar(select(User.id).where(User.email.in_(emails)).limit(1)):
        sys.exit("Test nalozi već postoje. Za sveže podatke: python -m app.seed_test ponovo")
    if not db.scalar(select(City.id).limit(1)) or not db.scalar(select(Specialty.id).limit(1)):
        sys.exit("Prvo pokreni: python -m app.seed")
    ex = {e.name: e for e in db.scalars(select(Exercise).where(Exercise.is_official))}
    if "Trčanje na vreme" not in ex or "Čučanj sa šipkom" not in ex:
        sys.exit("Prvo pokreni: python -m app.seed_exercises")

    secret = hash_password(PASSWORD)
    year = plans.today().year

    def user(key, first, last, figure, birth, height, goal, level, per_week, place="gym", **more):
        return add_user(
            db, key, first, last, secret, username=f"test.{key}", figure=figure,
            birth_date=birth, height_cm=Decimal(height), goal=goal, experience=level,
            days_per_week=per_week, place=place, **more,
        )  # fmt: skip

    # ----- treneri -----
    jelena = user("trener", "Jelena", "Marić", "female", date(1991, 4, 12), 171, "strength",
                  "advanced", 4, city="Novi Sad", phone="+381 60 000 0001", days=400)  # fmt: skip
    trainer = add_trainer(
        db, jelena, ["Snaga", "Mršavljenje", "Početnici", "Funkcionalni trening"],
        [
            ("Licenca za personalnog trenera (test)", "Izmišljena akademija", year - 7, "approved"),
            ("Osnove sportske ishrane (test)", "Izmišljena akademija", year - 2, "pending"),
            ("Kurs masaže (test)", None, year - 4, "rejected"),
        ],
        headline="Snaga i zdrave navike, bez prečica.",
        bio="Ovo je test profil.\n\nRadim sa početnicima i rekreativcima. Prvo učimo tehniku, a "
        "zatim polako dižemo težine. Plan pravimo zajedno i menjamo ga prema tvom napretku.",
        workplace="Teretana Primer, Novi Sad", training_since=year - 8, works_online=True,
        availability="limited", max_clients=8, instagram="pronadji.se.test",
        youtube="https://www.youtube.com/@pronadji-se-test",
    )  # fmt: skip
    bojan = user("trener2", "Bojan", "Lazić", "male", date(1986, 9, 3), 182, "general_health",
                 "advanced", 3, city="Beograd", days=500)  # fmt: skip
    trainer2 = add_trainer(
        db, bojan, ["Mišićna masa", "Rekreativci"],
        [("Licenca za personalnog trenera (test)", "Izmišljena akademija", year - 12, "approved")],
        headline="Trening koji se uklapa u tvoj dan.", bio="Ovo je test profil.",
        workplace="Teretana Primer, Beograd", training_since=year - 13, availability="full",
    )  # fmt: skip

    # ----- vežbe i šabloni -----
    pause = "Čučanj sa pauzom od 3 sekunde"
    ex[pause] = Exercise(
        name=pause, muscle_group="Noge", measure="reps", level="intermediate",
        created_by=jelena.id, description="Zadrži se 3 sekunde u donjem položaju.",
    )  # fmt: skip
    db.add(ex[pause])
    db.flush()

    lower = add_template(db, jelena, ex, "Donji deo tela", "strength", "gym", 60, [
        ("Čučanj sa šipkom", 4, {"reps": 8, "weight_kg": 70}, 120),
        ("Rumunsko mrtvo dizanje", 3, {"reps": 10, "weight_kg": 60}, 90),
        (pause, 2, {"reps": 6, "weight_kg": 45}, 90),
        ("Podizanje na prste", 3, {"reps": 15, "weight_kg": 40}, 60),
        ("Izdržaj (plank)", 3, {"seconds": 45}, 60),
    ], "Pre prve radne serije uradi dve lagane za zagrevanje.")  # fmt: skip
    upper = add_template(db, jelena, ex, "Gornji deo tela", "strength", "gym", 55, [
        ("Potisak sa grudi (bench press)", 4, {"reps": 8, "weight_kg": 65}, 120),
        ("Povlačenje na lat mašini", 3, {"reps": 10, "weight_kg": 55}, 90),
        ("Potisak bučicama za ramena", 3, {"reps": 10, "weight_kg": 16}, 90),
        ("Biceps pregib bučicama", 3, {"reps": 12, "weight_kg": 12}, 60),
    ])  # fmt: skip
    whole = add_template(db, jelena, ex, "Celo telo za početnike", "strength", "gym", 45, [
        ("Goblet čučanj", 3, {"reps": 12, "weight_kg": 14}, 75),
        ("Veslanje bučicom", 3, {"reps": 10, "weight_kg": 12}, 75),
        ("Hip thrust", 3, {"reps": 12, "weight_kg": 30}, 75),
        ("Bočni izdržaj", 2, {"seconds": 25}, 45),
    ])  # fmt: skip
    run = add_template(db, jelena, ex, "Lagano trčanje", "running", "outdoor", 35, [
        ("Hodanje", 1, {"distance_m": 500, "seconds": 360}, None),
        ("Trčanje", 2, {"distance_m": 2000, "seconds": 780}, 120),
    ])  # fmt: skip

    # ----- 1. lični profil -----
    me = user("korisnik", "Nemanja", "Vuković", "male", date(1994, 6, 18), 184, "recomposition",
              "intermediate", 4, city="Novi Sad", phone="+381 60 000 0002", days=300)  # fmt: skip
    ex["Zgibovi sa gumom"] = Exercise(
        name="Zgibovi sa gumom", muscle_group="Leđa", measure="reps", level="beginner",
        created_by=me.id, description="Guma pomaže u donjem delu pokreta.",
    )  # fmt: skip
    db.add(ex["Zgibovi sa gumom"])
    db.flush()
    push = add_template(db, me, ex, "Moj park trening", "street_workout", "outdoor", 40, [
        ("Zgibovi", 4, {"reps": 7}, 120),
        ("Zgibovi sa gumom", 2, {"reps": 10}, 90),
        ("Propadanja na razboju", 3, {"reps": 10}, 90),
        ("Vis na vratilu", 2, {"seconds": 40}, 60),
    ], "Za dane kada ne stignem u teretanu.")  # fmt: skip
    jog = add_template(db, me, ex, "Jutarnje trčanje", "running", "outdoor", 30, [
        ("Trčanje", 1, {"distance_m": 5000, "seconds": 1740}, None),
    ])  # fmt: skip
    add_measurements(db, me, [212, 182, 152, 122, 92, 62, 32, 3], (94, 85.4), (26, 18.5),
                     (39, 43.5), (99, 88), trainer=jelena)  # fmt: skip
    # Pre početka saradnje sa Jelenom merenja je upisivao tadašnji trener
    for row in db.scalars(
        select(BodyMeasurement).where(
            BodyMeasurement.user_id == me.id, BodyMeasurement.entered_by == jelena.id,
            BodyMeasurement.measured_on < plans.today() - timedelta(days=95),
        )
    ):  # fmt: skip
        row.entered_by = bojan.id
    add_collaboration(db, me, trainer2, 230, ended=110, ended_by=me, mode="in_person",
                      notes=[(200, "Voli kratke treninge.")])  # fmt: skip
    with_me = add_collaboration(
        db, me, trainer, 95, count=True, times="Radnim danima posle 17 h",
        message="Zdravo Jelena! Želim da skinem masne naslage i ojačam. Treniram oko dve godine.",
        injuries="Povremeno me boli desno rame.",
        notes=[
            (94, "Prvi razgovor: cilj je 82 kg i 100 kg na čučnju."),
            (40, "Rame je bolje. Bench povećavamo najviše 2,5 kg na dve nedelje."),
            (5, "Tražio je kraći trening petkom."),
        ],
    )  # fmt: skip
    old = add_plan(db, me, bojan, "Prvi plan u teretani", -225, -115, "finished")
    lower2 = add_template(db, bojan, ex, "Osnovni trening", "strength", "gym", 50, [
        ("Leg press", 3, {"reps": 12, "weight_kg": 90}, 90),
        ("Sklekovi", 3, {"reps": 12}, 60),
        ("Veslanje bučicom", 3, {"reps": 10, "weight_kg": 14}, 90),
    ])  # fmt: skip
    add_history(db, me, bojan, [lower2], old, range(-222, -115, 7))
    plan = add_plan(db, me, jelena, "Snaga i manje masti", -84, 28)
    made = add_history(
        db, me, jelena, [lower, upper], plan, range(-82, 27, 2),
        special={
            -2: {"result": "partial", "feeling": "hard", "note": "Morao sam ranije da krenem."},
            -6: {"result": "planned"},
            -8: {"note": "Odličan trening, čučanj je išao lako."},
            -20: {"result": "planned"},
            -34: {"result": "partial", "feeling": "hard"},
        },
    )  # fmt: skip
    # Jedna dodatna serija preko plana
    extra = made[-4].exercises[0]
    extra.sets.append(
        WorkoutSet(
            set_number=len(extra.sets) + 1, done_reps=5, done_at=made[-4].finished_at,
            done_weight_kg=extra.sets[0].done_weight_kg + 5,
        )
    )  # fmt: skip
    # Treninzi van plana: trener ih vidi, ali ne može da ih menja
    add_workout(db, me, me, jog, 0, result="done", at=time(7), feeling="easy", note="5 km pre posla.")
    add_workout(db, me, me, push, -9, result="done", at=time(10), feeling="right")
    add_workout(db, me, me, jog, 5, at=time(7))
    moved = made[4]
    day = moved.scheduled_on
    add_change(db, plan, jelena, "trening_premesten", {
        "name": moved.name, "old": {"day": str(day - timedelta(days=1)), "time": "18:00"},
        "new": {"day": str(day), "time": "18:00"},
    }, 1, moved)  # fmt: skip
    add_change(db, plan, me, "trening_dodat",
               {"name": made[26].name, "scheduled_on": str(made[26].scheduled_on)}, 1, made[26])  # fmt: skip

    add_goal(db, me, "Skinuti na 82 kg", "weight_kg", 94, 82, due=90, days=95)
    add_goal(db, me, "Struk ispod 85 cm", "waist_cm", 99, 85, due=120, days=95)
    add_goal(db, me, "Čučanj 100 kg", "exercise_weight", 60, 100, due=-3, days=80,
             exercise=ex["Čučanj sa šipkom"])  # fmt: skip
    add_goal(db, me, "7 zgibova u seriji", "exercise_reps", 3, 7, exercise=ex["Zgibovi"], days=70)
    add_goal(db, me, "4 treninga nedeljno", "workouts_per_week", 0, 4)
    add_goal(db, me, "16 treninga mesečno", "workouts_per_month", 0, 16)
    add_goal(db, me, "20 nedelja zaredom", "weeks_in_row", 0, 20)
    add_goal(db, me, "Istrčati 5 km", "exercise_distance", 2000, 5000, status="achieved",
             exercise=ex["Trčanje"], days=150)  # fmt: skip
    add_goal(db, me, "Izdržaj 3 minuta", "exercise_seconds", 30, 180, status="abandoned",
             exercise=ex["Izdržaj (plank)"], days=140)  # fmt: skip

    add_appointments(db, with_me, 18, [
        *[(-4 - 14 * n, "done", "Tehnika čučnja") for n in range(6)],
        (-11, "cancelled", "Bench press"), (2, "confirmed", "Donji deo tela"),
        (4, "pending", "Gornji deo tela"), (9, "pending", "Provera napretka"),
        (6, "cancelled", "Mobilnost ramena"),
    ])  # fmt: skip
    add_chat(db, me, trainer, [
        ("t", 94, 13, "Zdravo Nemanja! Prihvatila sam zahtev. Kada ti odgovara prvi trening?"),
        ("k", 94, 14, "Zdravo! Može u sredu posle posla, oko 18 h?"),
        ("t", 94, 15, "Može, vidimo se."),
        ("k", 40, 9, "Rame me više ne boli, mogu li da vratim bench?"),
        ("t", 40, 10, "Super! Možeš, ali kreni sa manjom težinom nego ranije."),
        ("k", 8, 20, "Danas je čučanj išao baš lako."),
        ("t", 7, 9, "Video se napredak i u merenjima. Od sledeće nedelje dodajemo 2,5 kg."),
        ("k", 2, 19, "Danas sam morao ranije da krenem, uradio sam pola treninga."),
        ("t", 1, 9, "Ništa strašno. Prebacila sam ti jedan trening da imaš dan odmora."),
        ("t", 1, 9, "Pogledaj i nove termine, čekaju tvoju potvrdu."),
    ], unread=2)  # fmt: skip
    add_chat(db, me, trainer2, [
        ("k", 112, 17, "Bojane, menjam teretanu pa završavam saradnju. Hvala na svemu!"),
        ("t", 111, 9, "Hvala tebi i srećno dalje!"),
    ])  # fmt: skip
    saved = db.scalars(select(Post.id).where(Post.status == PostStatus.published).limit(3)).all()
    db.add_all(SavedPost(user_id=me.id, post_id=post_id) for post_id in saved)

    # ----- 2. Ana: trening upravo traje -----
    ana = user("ana", "Ana", "Tomić", "female", date(1998, 2, 7), 168, "endurance", "beginner", 3,
               "outdoor", city="Novi Sad", days=160)  # fmt: skip
    add_measurements(db, ana, [118, 88, 58, 28, 1], (71, 66.2), (31, 27), (34, 36.5), (82, 76.5),
                     trainer=jelena)  # fmt: skip
    with_ana = add_collaboration(
        db, ana, trainer, 120, share=BODY, count=True, injuries="Istegnut levi zglob pre godinu dana.",
        notes=[(100, "Spremamo prvih 10 km. Zagrevanje zgloba pre svakog trčanja.")],
        review=(5, "Strpljiva i uvek objasni zašto nešto radimo.", "approved", 30),
    )  # fmt: skip
    ana_plan = add_plan(db, ana, jelena, "Do prvih 10 km", -56, 56)
    add_history(db, ana, jelena, [run, run, whole], ana_plan, [*range(-54, 0, 3), 0, *range(3, 30, 3)],
                special={0: {"result": "in_progress"}, -12: {"result": "planned"}})  # fmt: skip
    add_goal(db, ana, "Istrčati 10 km", "exercise_distance", 1000, 10000, due=60,
             exercise=ex["Trčanje"])  # fmt: skip
    add_goal(db, ana, "Doći do 64 kg", "weight_kg", 71, 64, days=118)
    add_appointments(db, with_ana, 10, [
        *[(-3 - 7 * n, "done", "Tehnika trčanja") for n in range(7)],
        (1, "confirmed", "Intervali"), (8, "pending", "Celo telo"),
    ], "Park Primer, trim staza")  # fmt: skip
    add_chat(db, ana, trainer, [
        ("t", 119, 13, "Dobro došla, Ana! Prve dve nedelje idemo lagano."),
        ("k", 3, 18, "Istrčala sam 4 km bez stajanja!"),
        ("t", 3, 19, "Bravo! To je odličan rezultat."),
        ("k", 0, 8, "Da li sledeći put možemo pola sata kasnije?"),
        ("k", 0, 8, "I treba li da ponesem prostirku?"),
    ], unread=2)  # fmt: skip

    # ----- 3. Stefan: dugo ne trenira -----
    stefan = user("stefan", "Stefan", "Ristić", "male", date(1989, 11, 23), 179, "weight_loss",
                  "beginner", 3, city="Novi Sad", phone="+381 60 000 0003", days=130)  # fmt: skip
    add_measurements(db, stefan, [88, 58, 29], (108, 101.5), (34, 31), (34, 35.5), (114, 107),
                     trainer=jelena)  # fmt: skip
    with_stefan = add_collaboration(db, stefan, trainer, 90, count=True, notes=[
        (12, "Preskače treninge zbog posla. Pozvati ga ako se ne javi do vikenda."),
    ])  # fmt: skip
    stefan_plan = add_plan(db, stefan, jelena, "Prvih 10 kilograma", -84, 28)
    add_history(db, stefan, jelena, [whole], stefan_plan, [*range(-82, -11, 5), -9, -5, 3, 7],
                special={-9: {"result": "planned"}, -5: {"result": "planned"}})  # fmt: skip
    add_goal(db, stefan, "Ispod 98 kg", "weight_kg", 108, 98, due=45, days=88)
    add_appointments(db, with_stefan, 16, [
        *[(-19 - 7 * n, "done", "Celo telo") for n in range(4)],
        (-1, "confirmed", "Celo telo"), (3, "pending", "Povratak u ritam"),
    ])  # fmt: skip
    add_chat(db, stefan, trainer, [
        ("k", 13, 21, "Ova nedelja je haos na poslu, javljam se."),
        ("t", 12, 9, "Razumem. I 20 minuta kod kuće je bolje nego ništa."),
        ("t", 2, 9, "Stefane, kako si? Vidimo se sutra?"),
    ], unread=1)  # fmt: skip

    # ----- 4. Milica: deli samo masu i visinu -----
    milica = user("milica", "Milica", "Đurić", "female", date(2000, 8, 30), 165, "weight_loss",
                  "intermediate", 3, city="Sombor", days=100)  # fmt: skip
    add_measurements(db, milica, [58, 30, 6], (74, 70.8), (32, 29.5), (34, 35), (84, 80))
    with_milica = add_collaboration(
        db, milica, trainer, 60, share={"weight_height"}, mode="online", count=True,
        review=(4, "Plan je odličan, ponekad malo duže čekam odgovor.", "pending", 2),
    )  # fmt: skip
    milica_plan = add_plan(db, milica, jelena, "Online plan za tri dana", -56, 28)
    add_history(db, milica, jelena, [whole, upper], milica_plan, range(-55, 27, 4))
    add_goal(db, milica, "Doći do 66 kg", "weight_kg", 74, 66, days=58)
    add_appointments(db, with_milica, 12, [
        (-20, "done", "Provera tehnike"), (5, "confirmed", "Mesečni pregled plana"),
    ], "Online")  # fmt: skip
    add_chat(db, milica, trainer, [
        ("k", 6, 12, "Upisala sam novo merenje."),
        ("t", 5, 9, "Vidim, ide sjajno. Ostajemo na istom planu još dve nedelje."),
    ])  # fmt: skip

    # ----- 5. Dušan: ne deli ništa -----
    dusan = user("dusan", "Dušan", "Popov", "male", date(1996, 1, 15), 188, "strength", "advanced",
                 4, city="Zrenjanin", days=90)  # fmt: skip
    with_dusan = add_collaboration(db, dusan, trainer, 45, share=())
    dusan_plan = add_plan(db, dusan, jelena, "Ciklus snage", -42, 21)
    add_history(db, dusan, jelena, [lower, upper], dusan_plan, [*range(-41, 0, 2), *range(1, 20, 2)])
    add_goal(db, dusan, "Bench 90 kg", "exercise_weight", 55, 90, due=70, days=42,
             exercise=ex["Potisak sa grudi (bench press)"])  # fmt: skip
    add_appointments(db, with_dusan, 14, [
        (-7, "done", "Maksimalna snaga"), (0, "confirmed", "Bench press"),
    ])  # fmt: skip

    # ----- 6. Ivana: ništa nije zakazano -----
    ivana = user("ivana", "Ivana", "Stojić", "female", date(1985, 5, 9), 172, "comeback",
                 "beginner", 2, city="Novi Sad", days=170)  # fmt: skip
    add_measurements(db, ivana, [150, 120, 90], (69, 68), (30, 29.5), (35, 35.3), (79, 78),
                     trainer=jelena)  # fmt: skip
    add_collaboration(db, ivana, trainer, 152, share=BODY)
    ivana_plan = add_plan(db, ivana, jelena, "Povratak posle pauze", -120, -24, "finished")
    add_history(db, ivana, jelena, [whole], ivana_plan, range(-118, -24, 6))
    add_goal(db, ivana, "2 treninga nedeljno", "workouts_per_week", 0, 2, days=118)

    # ----- 7. Filip: nov klijent -----
    filip = add_user(db, "filip", "Filip", "Janković", secret, days=3, figure="male",
                     phone="+381 60 000 0004")  # fmt: skip
    add_collaboration(db, filip, trainer, 1, share={"phone"}, goal="muscle_gain",
                      message="Zdravo, potpuni sam početnik i treba mi plan za teretanu.")  # fmt: skip

    # ----- bivši klijenti -----
    katarina = user("katarina", "Katarina", "Savić", "female", date(1993, 3, 21), 170,
                    "general_health", "intermediate", 3, days=380)  # fmt: skip
    ognjen = user("ognjen", "Ognjen", "Babić", "male", date(1999, 12, 2), 181, "muscle_gain",
                  "intermediate", 4, days=330)  # fmt: skip
    add_collaboration(
        db, katarina, trainer, 350, ended=70, ended_by=jelena, share=BODY,
        notes=[(300, "Najviše joj prijaju jutarnji treninzi."), (71, "Dogovoren kraj saradnje.")],
        review=(5, "Posle deset meseci treniram sama i znam šta radim.", "approved", 65),
    )  # fmt: skip
    add_collaboration(
        db, ognjen, trainer, 300, ended=140, ended_by=ognjen, share=(),
        review=(3, "Dobar plan, ali mi termini nisu odgovarali.", "approved", 138),
    )  # fmt: skip
    add_chat(db, katarina, trainer, [
        ("t", 70, 12, "Hvala na saradnji, Katarina! Srećno dalje."),
        ("k", 69, 9, "Hvala i tebi!"),
    ], blocked_by_trainer=True)  # fmt: skip

    # ----- zahtevi -----
    tamara = user("tamara", "Tamara", "Nedić", "female", date(1997, 7, 4), 169, "weight_loss",
                  "beginner", 3, city="Novi Sad", days=20)  # fmt: skip
    add_measurements(db, tamara, [10], (78, 78), (33, 33), (33, 33), (86, 86))
    vladimir = user("vladimir", "Vladimir", "Kovač", "male", date(1990, 10, 10), 177, "strength",
                    "intermediate", 4, days=40)  # fmt: skip
    sofija = user("sofija", "Sofija", "Krstić", "female", date(1995, 1, 28), 166, "race",
                  "advanced", 5, "outdoor", days=50)  # fmt: skip
    relja = user("relja", "Relja", "Matić", "male", date(2001, 5, 17), 190, "muscle_gain",
                 "beginner", 3, days=60)  # fmt: skip
    waiting = add_request(
        db, tamara, trainer, 0, "Zdravo! Želim da skinem 10 kg i naučim da treniram bez straha od "
        "sprava.", share=BODY, seen=False, injuries="Bol u donjem delu leđa posle dugog sedenja.",
        times="Ponedeljak, sreda i petak pre podne",
    )  # fmt: skip
    seen = add_request(
        db, vladimir, trainer, 3, "Treniram sam dve godine, ali sam stao sa napretkom. Zanima me "
        "online saradnja.", mode="online",
    )  # fmt: skip
    add_request(
        db, sofija, trainer, 15, "Spremam maraton, treba mi plan trčanja.", "rejected",
        reply="Hvala na poverenju! Maraton nije moja oblast, pa ti predlažem trenera za trčanje.",
    )  # fmt: skip
    add_request(db, relja, trainer, 25, "Zdravo, zanima me saradnja.", "withdrawn", seen=False)
    add_user(db, "novi", "Novi", "Korisnik", secret, days=0, verified=False)

    # ----- admin deo -----
    admin = add_user(db, "admin", "Admin", "Test", secret, days=400)
    admin.is_staff = True
    writer = add_user(db, "autor", "Petra", "Ilić", secret, days=90)
    writer.can_write_posts = True
    add_question(db, me, [
        ("k", 1, 18, "Zdravo, kako da promenim jedinicu za težinu?"),
        ("k", 1, 18, "Tražio sam u podešavanjima, ali nisam našao."),
    ])  # fmt: skip
    add_question(db, vladimir, [
        ("k", 6, 9, "Da li se sajt naplaćuje?"),
        ("t", 6, 11, "Zdravo! Ne, sajt je besplatan."),
        ("k", 0, 8, "Super, hvala! A mogu li da promenim email adresu?"),
    ])  # fmt: skip
    cities = {city.name: city.id for city in db.scalars(select(City))}
    gear = {item.name: item.id for item in db.scalars(select(Equipment))}
    for sender, city, name, address, lat, lng, surface, items, text in [
        (me, "Novi Sad", "Test park kod mosta", "Test adresa 1", "45.250000", "19.850000",
         "Gumena", ["Vratilo", "Razboj"], "Uveče je lepo osvetljen."),
        (ana, "Sombor", "Test park sa linkom", "https://maps.app.goo.gl/test", None, None,
         None, ["Vratilo"], None),
        (vladimir, "Beograd", "Test park bez podataka", None, None, None, None, [], None),
    ]:  # fmt: skip
        park = Park(
            city_id=cities[city], name=name, address=address, latitude=lat, longitude=lng,
            surface=surface, description=text, submitted_by=sender.id,
            submitted_name=sender.first_name,
        )  # fmt: skip
        db.add(park)
        db.flush()
        db.add_all(ParkEquipment(park_id=park.id, equipment_id=gear[i]) for i in items if i in gear)
    for sender, topic, text in [
        (ana, "Predlog nove funkcionalnosti", "Bilo bi super da postoji tamna tema."),
        (milica, "Prijava problema", "Na telefonu mi se jednom nije učitala mapa parkova."),
    ]:
        db.add(Feedback(user_id=sender.id, name=sender.first_name, email=sender.email,
                        topic=topic, message=text))  # fmt: skip

    # ----- Jelena ima i svoj lični profil -----
    add_measurements(db, jelena, [64, 4], (63.5, 63), (23, 22), (41, 42), (71, 70))
    own_plan = add_plan(db, jelena, jelena, "Moj plan", -28, 28)
    add_history(db, jelena, jelena, [lower, upper], own_plan, range(-27, 27, 3), at=time(7))
    add_goal(db, jelena, "Čučanj 80 kg", "exercise_weight", 60, 80, exercise=ex["Čučanj sa šipkom"])

    # ----- obaveštenja -----
    client_link = "/trener/klijenti/{}".format
    notify(db, jelena, [
        ("novi_utisak", "Objavljen je novi utisak o tebi", "/trener/utisci", 29, True),
        ("saradnja_zavrsena", "Saradnja je završena: Ognjen Babić", "/trener/bivsi-klijenti", 140, True),
        ("novi_zahtev", "Novi zahtev za saradnju: Vladimir Kovač", f"/trener/zahtevi/{seen.id}", 3, True),
        ("nova_merenja", "Novo merenje: Milica Đurić", client_link(with_milica.id), 6, True),
        ("trening_zavrsen", "Završen trening: Nemanja Vuković", client_link(with_me.id), 2, False),
        ("termin_potvrdjen", "Potvrđen termin: Ana Tomić", client_link(with_ana.id), 1, False),
        ("termin_otkazan", "Otkazan termin: Nemanja Vuković", client_link(with_me.id), 1, False),
        ("plan_izmenjen", "Izmena plana: Nemanja Vuković", client_link(with_me.id), 1, False),
        ("novi_zahtev", "Novi zahtev za saradnju: Tamara Nedić", f"/trener/zahtevi/{waiting.id}", 0, False),
    ])  # fmt: skip
    notify(db, me, [
        ("zahtev_prihvacen", "Zahtev je prihvaćen: Jelena Marić", "/moj-plan/trener", 95, True),
        ("nova_merenja", "Upisano je novo merenje: Jelena Marić", "/moj-plan/kalendar", 3, True),
        ("termin_otkazan", "Otkazan termin: Jelena Marić", "/moj-plan/kalendar", 2, True),
        ("plan_izmenjen", "Izmena plana: Jelena Marić", "/moj-plan/kalendar", 1, False),
        ("novi_termin", "Novi termin: Jelena Marić", "/moj-plan/kalendar", 1, False),
    ])  # fmt: skip
    notify(db, filip, [
        ("zahtev_prihvacen", "Zahtev je prihvaćen: Jelena Marić", "/moj-plan/trener", 1, False),
    ])
    notify(db, sofija, [
        ("zahtev_odbijen", "Zahtev je odbijen: Jelena Marić", "/moj-plan/trener", 15, False),
    ])

    # Sve se upisuje odjednom: ako nešto pukne, u bazi ne ostaje ništa napola
    db.commit()
    return (
        f"Napravljeno test naloga: {len(KEYS)}. Lozinka za sve: {PASSWORD}\n"
        f"  lični profil: {me.email}\n"
        f"  trener:       {jelena.email}\n"
        f"  admin:        {admin.email}\n"
        "Ostali nalozi su opisani na vrhu fajla app/seed_test.py."
    )


def remove(db) -> str:
    removed = 0
    for key in KEYS:
        user = db.scalar(select(User).where(User.email == EMAIL.format(key)))
        if user is not None:
            # Predloženi park bi inače ostao na sajtu, a jedini administrator ne sme da se obriše
            db.execute(delete(Park).where(Park.submitted_by == user.id))
            user.is_staff = False
            db.flush()
            delete_account(db, user)
            db.expunge_all()
            removed += 1
    return f"Obrisano test naloga: {removed}."


def again(db) -> str:
    return f"{remove(db)}\n{add(db)}"


ACTIONS = {"": add, "ponovo": again, "obrisi": remove}


def main() -> None:
    if IS_PRODUCTION or not IS_LOCAL_DATABASE:
        sys.exit("Ovo su test nalozi sa poznatom lozinkom i ne smeju na pravi sajt.")
    action = ACTIONS.get(" ".join(sys.argv[1:]))
    if action is None:
        sys.exit(__doc__)
    with SessionLocal() as db:
        print(action(db))


if __name__ == "__main__":
    main()
