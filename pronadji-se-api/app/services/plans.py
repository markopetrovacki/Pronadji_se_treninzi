"""Pravila za planove i treninge. Ista važe i za korisnika i za njegovog trenera."""

from dataclasses import dataclass
from datetime import date, datetime, timedelta
from zoneinfo import ZoneInfo

from fastapi import HTTPException, status
from sqlalchemy import func, or_, select
from sqlalchemy.orm import Session, selectinload

from app.models import (
    Appointment,
    AppointmentStatus,
    Plan,
    PlanChange,
    PlanStatus,
    TemplateExercise,
    User,
    Workout,
    WorkoutExercise,
    WorkoutSet,
    WorkoutStatus,
    WorkoutTemplate,
)
from app.schemas.plans import (
    DayOut,
    PlanCreate,
    PlanUpdate,
    PreviousExercise,
    SetDone,
    WeekOut,
    WorkoutCard,
    WorkoutContent,
    WorkoutCreate,
    WorkoutExerciseOut,
    WorkoutFinish,
    WorkoutMove,
    WorkoutOut,
    WorkoutTotals,
)
from app.services import notifications
from app.services.exercises import check_set, load_exercises

TIMEZONE = ZoneInfo("Europe/Belgrade")
SET_FIELDS = ("reps", "weight_kg", "seconds", "distance_m")
MAX_SETS = 20
MAX_RANGE_DAYS = 200
# Nije započet: sme da se menja i briše
UNSTARTED = (WorkoutStatus.planned, WorkoutStatus.proposed)
OPEN_APPOINTMENT = (AppointmentStatus.pending, AppointmentStatus.confirmed)


@dataclass
class PlanAccess:
    """Čiji je plan (owner) i ko ga trenutno koristi (actor: korisnik ili njegov trener)."""

    owner: User
    actor: User

    @property
    def is_owner(self) -> bool:
        return self.owner.id == self.actor.id


def today() -> date:
    return datetime.now(TIMEZONE).date()


def not_found(message: str) -> HTTPException:
    return HTTPException(status.HTTP_404_NOT_FOUND, message)


def conflict(message: str) -> HTTPException:
    return HTTPException(status.HTTP_409_CONFLICT, message)


def log_change(
    db: Session,
    access: PlanAccess,
    plan_id: int | None,
    action: str,
    details: dict,
    workout=None,
    notify: bool = True,
) -> None:
    """Upisuje ko je i šta promenio. Treninzi van plana nemaju istoriju."""
    if plan_id is None:
        return
    db.add(
        PlanChange(
            plan_id=plan_id,
            workout_id=workout.id if workout else None,
            changed_by=access.actor.id,
            action=action,
            details=details,
        )
    )
    if not notify:
        return
    # Druga strana dobija obaveštenje da je plan promenjen
    if access.is_owner:
        notifications.tell_trainer(db, access.owner, "plan_izmenjen", "Izmena plana")
    else:
        notifications.tell_client(
            db, access.owner.id, access.actor, "plan_izmenjen", "Izmena plana"
        )


# ---------- PLANOVI ----------


def get_plan(db: Session, access: PlanAccess, plan_id: int, lock: bool = False) -> Plan:
    query = select(Plan).where(Plan.id == plan_id, Plan.user_id == access.owner.id)
    if lock:
        query = query.with_for_update().execution_options(populate_existing=True)
    plan = db.scalar(query)
    if plan is None:
        raise not_found("Plan ne postoji.")
    return plan


def check_plan(db: Session, plan: Plan) -> None:
    if plan.ends_on is not None and plan.ends_on < plan.starts_on:
        raise HTTPException(
            status.HTTP_422_UNPROCESSABLE_CONTENT, "Kraj plana ne može biti pre početka."
        )
    if plan.status == PlanStatus.active:
        other = db.scalar(
            select(Plan.name).where(
                Plan.user_id == plan.user_id,
                Plan.status == PlanStatus.active,
                Plan.id != (plan.id or 0),
            )
        )
        if other:
            raise conflict(f"Već postoji aktivan plan „{other}“. Prvo ga završi.")


def lock_owner(db: Session, access: PlanAccess) -> None:
    """Sprečava da dva istovremena zahteva naprave dva aktivna plana."""
    db.execute(select(User.id).where(User.id == access.owner.id).with_for_update())


def create_plan(db: Session, access: PlanAccess, data: PlanCreate) -> Plan:
    lock_owner(db, access)
    plan = Plan(user_id=access.owner.id, created_by=access.actor.id, **data.model_dump())
    check_plan(db, plan)
    db.add(plan)
    db.flush()
    log_change(db, access, plan.id, "plan_napravljen", {"name": plan.name})
    db.commit()
    return plan


def update_plan(db: Session, access: PlanAccess, plan_id: int, data: PlanUpdate) -> Plan:
    lock_owner(db, access)
    plan = get_plan(db, access, plan_id, lock=True)
    old, new = {}, {}
    with db.no_autoflush:
        for name, value in data.model_dump(exclude_unset=True).items():
            if getattr(plan, name) != value:
                old[name], new[name] = getattr(plan, name), value
                setattr(plan, name, value)
        if not new:
            return plan
        check_plan(db, plan)
        outside = [Workout.scheduled_on < plan.starts_on]
        if plan.ends_on is not None:
            outside.append(Workout.scheduled_on > plan.ends_on)
        if db.scalar(select(Workout.id).where(Workout.plan_id == plan.id, or_(*outside)).limit(1)):
            raise conflict("Neki treninzi bi ostali van datuma plana. Prvo ih premesti.")
        if new.get("status") == PlanStatus.finished:
            _delete_upcoming(db, plan)
    # mode="json" pretvara datume u tekst, da mogu da se upišu u istoriju
    as_text = PlanUpdate.model_construct
    log_change(
        db,
        access,
        plan.id,
        "plan_izmenjen",
        {
            "old": as_text(**old).model_dump(mode="json", exclude_unset=True),
            "new": as_text(**new).model_dump(mode="json", exclude_unset=True),
        },
    )
    db.commit()
    return plan


def _delete_upcoming(db: Session, plan: Plan) -> None:
    """Završen plan više nema budućih treninga. Urađeni i propušteni ostaju."""
    for workout in db.scalars(
        select(Workout).where(
            Workout.plan_id == plan.id,
            Workout.status.in_(UNSTARTED),
            Workout.scheduled_on >= today(),
        )
    ):
        db.delete(workout)


def delete_plan(db: Session, access: PlanAccess, plan_id: int) -> None:
    """Briše plan i treninge koji nisu započeti. Urađeni treninzi ostaju u istoriji."""
    plan = get_plan(db, access, plan_id, lock=True)
    for workout in db.scalars(
        select(Workout).where(
            Workout.plan_id == plan.id, Workout.status.in_(UNSTARTED)
        )
    ):
        db.delete(workout)
    db.delete(plan)
    db.commit()


def _open_plan_for(db: Session, access: PlanAccess, plan_id: int, day: date) -> Plan:
    plan = get_plan(db, access, plan_id, lock=True)
    if plan.status == PlanStatus.finished:
        raise conflict("Plan je završen.")
    if day < plan.starts_on or (plan.ends_on is not None and day > plan.ends_on):
        raise conflict("Izabrani dan je van datuma plana.")
    return plan


# ---------- TRENINZI ----------


def get_workout(db: Session, access: PlanAccess, workout_id: int, lock: bool = False) -> Workout:
    if lock:
        # Zaključavanje sprečava da trener menja trening u trenutku kad ga klijent započinje
        db.execute(
            select(Workout.id)
            .where(Workout.id == workout_id, Workout.user_id == access.owner.id)
            .with_for_update()
        )
    workout = db.scalar(
        select(Workout)
        .where(Workout.id == workout_id, Workout.user_id == access.owner.id)
        .options(
            selectinload(Workout.exercises).selectinload(WorkoutExercise.sets),
            selectinload(Workout.exercises).joinedload(WorkoutExercise.exercise),
        )
        .execution_options(populate_existing=True)
    )
    if workout is None:
        raise not_found("Trening ne postoji.")
    return workout


def require_accepted(workout: Workout) -> None:
    if workout.status == WorkoutStatus.proposed:
        raise conflict("Trener je predložio ovaj trening. Prvo ga prihvati.")


def open_appointment(db: Session, workout: Workout) -> Appointment | None:
    """Zakazan termin sa trenerom kome trening pripada."""
    return db.scalar(
        select(Appointment).where(
            Appointment.workout_id == workout.id, Appointment.status.in_(OPEN_APPOINTMENT)
        )
    )


def active_plan_id(db: Session, user_id: int, day: date) -> int | None:
    """Aktivan plan kome taj dan pripada."""
    return db.scalar(
        select(Plan.id).where(
            Plan.user_id == user_id,
            Plan.status == PlanStatus.active,
            Plan.starts_on <= day,
            or_(Plan.ends_on.is_(None), Plan.ends_on >= day),
        )
    )


def get_editable_workout(db: Session, access: PlanAccess, workout_id: int) -> Workout:
    """Trening čiji sadržaj ili dan smeju da se menjaju."""
    workout = get_workout(db, access, workout_id, lock=True)
    if (
        not access.is_owner
        and workout.plan_id is None
        and workout.created_by != access.actor.id
    ):
        raise HTTPException(
            status.HTTP_403_FORBIDDEN, "Ovo je klijentov trening van plana. Možeš samo da ga vidiš."
        )
    if access.is_owner:
        require_accepted(workout)
    if workout.status not in UNSTARTED:
        raise conflict("Trening je već započet ili urađen, pa plan ne može da se menja.")
    return workout


def _planned_sets(rows: list[dict]) -> list[WorkoutSet]:
    return [
        WorkoutSet(set_number=number, **{f"planned_{name}": row[name] for name in SET_FIELDS})
        for number, row in enumerate(rows, start=1)
    ]


def from_template(db: Session, access: PlanAccess, template_id: int) -> dict:
    """Kopira šablon, pa kasnija izmena šablona ne menja treninge."""
    template = db.scalar(
        select(WorkoutTemplate)
        .where(
            WorkoutTemplate.id == template_id,
            or_(WorkoutTemplate.owner_id == access.actor.id, WorkoutTemplate.owner_id.is_(None)),
        )
        .options(
            selectinload(WorkoutTemplate.exercises).selectinload(TemplateExercise.sets),
            selectinload(WorkoutTemplate.exercises).joinedload(TemplateExercise.exercise),
        )
    )
    if template is None:
        raise not_found("Šablon ne postoji.")
    return {
        "template_id": template.id,
        "name": template.name,
        "type": template.type,
        "place": template.place,
        "duration_min": template.duration_min,
        "exercises": [
            WorkoutExercise(
                exercise=item.exercise,
                position=item.position,
                rest_seconds=item.rest_seconds,
                note=item.note,
                sets=_planned_sets(
                    [{name: getattr(s, name) for name in SET_FIELDS} for s in item.sets]
                ),
            )
            for item in template.exercises
        ],
    }


def _from_content(
    db: Session, access: PlanAccess, content: WorkoutContent, current: Workout | None = None
) -> dict:
    # Vežbe koje su već u treningu smeju da ostanu, čak i ako ih je dodala druga strana
    exercises = {e.exercise_id: e.exercise for e in current.exercises} if current else {}
    missing = {item.exercise_id for item in content.exercises} - exercises.keys()
    exercises |= load_exercises(db, missing, access.owner.id, access.actor.id)

    items = []
    for position, item in enumerate(content.exercises, start=1):
        exercise = exercises[item.exercise_id]
        rows = [s.model_dump() for s in item.sets]
        for row in rows:
            check_set(exercise, row)
        items.append(
            WorkoutExercise(
                exercise=exercise,
                position=position,
                rest_seconds=item.rest_seconds,
                note=item.note,
                sets=_planned_sets(rows),
            )
        )
    return content.model_dump(exclude={"exercises", "note"}) | {"exercises": items}


def create_workout(db: Session, access: PlanAccess, data: WorkoutCreate) -> Workout:
    """Korisnikov trening odmah važi, a trenerov čeka da ga klijent odobri."""
    if not access.is_owner and data.scheduled_on < today():
        raise conflict("Trening ne može da se predloži za dan koji je prošao.")
    if data.plan_id is not None:
        _open_plan_for(db, access, data.plan_id, data.scheduled_on)

    if data.template_id is not None:
        fields = from_template(db, access, data.template_id)
    else:
        fields = _from_content(db, access, data.content)
    workout = Workout(
        user_id=access.owner.id,
        plan_id=data.plan_id,
        scheduled_on=data.scheduled_on,
        scheduled_time=data.scheduled_time,
        created_by=access.actor.id,
        status=WorkoutStatus.planned if access.is_owner else WorkoutStatus.proposed,
        **fields,
    )
    db.add(workout)
    db.flush()
    log_change(
        db,
        access,
        workout.plan_id,
        "trening_dodat",
        {"name": workout.name, "scheduled_on": str(workout.scheduled_on)},
        workout,
        notify=access.is_owner,
    )
    if not access.is_owner:
        notifications.tell_client(
            db,
            access.owner.id,
            access.actor,
            "predlog_treninga",
            "Novi trening čeka tvoje odobrenje",
            f"/moj-plan/kalendar?dan={workout.scheduled_on}#kalendar",
        )
    db.commit()
    return workout


def answer_proposal(db: Session, access: PlanAccess, workout_id: int, accept: bool) -> None:
    """Klijent prihvata ili odbija trenerov trening. Isti odgovor važi i za termin uz trening."""
    # Uvek istim redom: termin, pa trening (vidi app/services/appointments.py)
    appointment = db.scalar(
        select(Appointment)
        .where(Appointment.workout_id == workout_id, Appointment.status.in_(OPEN_APPOINTMENT))
        .with_for_update()
    )
    workout = get_workout(db, access, workout_id, lock=True)
    if workout.status != WorkoutStatus.proposed:
        raise conflict("Na ovaj trening je već odgovoreno.")
    if accept and workout.scheduled_on < today():
        raise conflict("Dan za ovaj trening je prošao.")
    if appointment is not None:
        appointment.status = (
            AppointmentStatus.confirmed if accept else AppointmentStatus.cancelled
        )
    log_change(
        db,
        access,
        workout.plan_id,
        "trening_prihvacen" if accept else "trening_odbijen",
        {"name": workout.name, "scheduled_on": str(workout.scheduled_on)},
        workout if accept else None,
        notify=False,
    )
    if accept:
        workout.status = WorkoutStatus.planned
        notifications.tell_trainer(db, access.owner, "trening_prihvacen", "Prihvaćen trening")
    else:
        db.delete(workout)
        notifications.tell_trainer(db, access.owner, "trening_odbijen", "Odbijen trening")
    db.commit()


def _summary(workout: Workout) -> dict:
    """Kratak opis treninga za istoriju izmena."""
    return {
        "name": workout.name,
        "exercises": [
            {
                "name": item.exercise.name,
                "sets": [
                    {
                        name: float(value) if name == "weight_kg" else value
                        for name in SET_FIELDS
                        if (value := getattr(s, f"planned_{name}")) is not None
                    }
                    for s in item.sets
                ],
            }
            for item in workout.exercises
        ],
    }


def replace_workout(
    db: Session, access: PlanAccess, workout_id: int, content: WorkoutContent
) -> Workout:
    workout = get_editable_workout(db, access, workout_id)
    old = _summary(workout)
    for name, value in _from_content(db, access, content, workout).items():
        setattr(workout, name, value)
    log_change(
        db,
        access,
        workout.plan_id,
        "trening_izmenjen",
        {"old": old, "new": _summary(workout)},
        workout,
    )
    db.commit()
    return workout


def move_workout(db: Session, access: PlanAccess, workout_id: int, data: WorkoutMove) -> Workout:
    workout = get_editable_workout(db, access, workout_id)
    if open_appointment(db, workout):
        raise conflict("Trening je vezan za termin sa trenerom, pa se pomera zajedno sa terminom.")
    if workout.plan_id is not None:
        _open_plan_for(db, access, workout.plan_id, data.scheduled_on)

    def when() -> dict:
        clock = workout.scheduled_time
        return {
            "day": str(workout.scheduled_on),
            "time": clock.isoformat("minutes") if clock else None,
        }

    old = when()
    workout.scheduled_on = data.scheduled_on
    workout.scheduled_time = data.scheduled_time
    if when() != old:
        log_change(
            db,
            access,
            workout.plan_id,
            "trening_premesten",
            {"name": workout.name, "old": old, "new": when()},
            workout,
        )
    db.commit()
    return workout


def delete_workout(db: Session, access: PlanAccess, workout_id: int) -> None:
    """Trener briše samo nezapočete treninge iz plana, a korisnik bilo koji svoj."""
    if access.is_owner:
        workout = get_workout(db, access, workout_id, lock=True)
        require_accepted(workout)
    else:
        workout = get_editable_workout(db, access, workout_id)
        if open_appointment(db, workout):
            raise conflict("Trening je vezan za termin. Promeni ga ili otkaži u terminu.")
    log_change(
        db,
        access,
        workout.plan_id,
        "trening_obrisan",
        {"name": workout.name, "scheduled_on": str(workout.scheduled_on)},
    )
    db.delete(workout)
    db.commit()


# ---------- URAĐENO (samo korisnik) ----------


def _start(workout: Workout) -> None:
    if workout.scheduled_on > today():
        raise conflict("Trening je zakazan za kasnije. Prvo ga premesti na današnji dan.")
    workout.status = WorkoutStatus.in_progress
    workout.started_at = func.now()


def start_workout(db: Session, access: PlanAccess, workout_id: int) -> Workout:
    workout = get_workout(db, access, workout_id, lock=True)
    require_accepted(workout)
    if workout.status != WorkoutStatus.planned:
        raise conflict("Trening je već započet.")
    _start(workout)
    db.commit()
    return workout


def _set_status(workout: Workout) -> None:
    done = [s.done_at is not None for item in workout.exercises for s in item.sets]
    workout.status = WorkoutStatus.done if all(done) else WorkoutStatus.partial


def save_set(
    db: Session, access: PlanAccess, workout_id: int, set_id: int, data: SetDone | None
) -> Workout:
    """Upisuje urađenu seriju, a None briše upis. Prva serija sama započinje trening."""
    workout = get_workout(db, access, workout_id, lock=True)
    found = [(e, s) for e in workout.exercises for s in e.sets if s.id == set_id]
    if not found:
        raise not_found("Serija ne postoji.")
    require_accepted(workout)
    item, row = found[0]
    if data is not None:
        check_set(item.exercise, data.model_dump())
        if workout.status == WorkoutStatus.planned:
            _start(workout)
    if data is None and _is_extra(row):
        item.sets.remove(row)  # dodatna serija bez upisa nema smisla
    else:
        for name in SET_FIELDS:
            setattr(row, f"done_{name}", getattr(data, name) if data else None)
        row.done_at = datetime.now(TIMEZONE) if data else None
    if workout.status in (WorkoutStatus.done, WorkoutStatus.partial):
        if all(s.done_at is None for e in workout.exercises for s in e.sets):
            raise conflict("Završen trening mora imati bar jednu urađenu seriju.")
        _set_status(workout)
    db.commit()
    return workout


def _is_extra(row: WorkoutSet) -> bool:
    """Serija koju je korisnik uradio preko plana."""
    return all(getattr(row, f"planned_{name}") is None for name in SET_FIELDS)


def add_set(
    db: Session, access: PlanAccess, workout_id: int, item_id: int, data: SetDone
) -> Workout:
    """Upisuje dodatnu seriju, koje nema u planu."""
    workout = get_workout(db, access, workout_id, lock=True)
    item = next((e for e in workout.exercises if e.id == item_id), None)
    if item is None:
        raise not_found("Vežba ne postoji u ovom treningu.")
    if len(item.sets) >= MAX_SETS:
        raise conflict(f"Vežba može imati najviše {MAX_SETS} serija.")
    require_accepted(workout)
    check_set(item.exercise, data.model_dump())
    if workout.status == WorkoutStatus.planned:
        _start(workout)
    item.sets.append(
        WorkoutSet(
            set_number=max((s.set_number for s in item.sets), default=0) + 1,
            done_at=datetime.now(TIMEZONE),
            **{f"done_{name}": getattr(data, name) for name in SET_FIELDS},
        )
    )
    db.commit()
    return workout


def get_previous(db: Session, access: PlanAccess, workout_id: int) -> list[PreviousExercise]:
    """Šta je korisnik uradio kada je poslednji put radio iste vežbe („Prošli put: 8“)."""
    workout = get_workout(db, access, workout_id)
    result = []
    for exercise_id in {item.exercise_id for item in workout.exercises}:
        last = db.scalar(
            select(WorkoutExercise)
            .join(Workout)
            .where(
                Workout.user_id == access.owner.id,
                Workout.id != workout.id,
                Workout.scheduled_on <= workout.scheduled_on,
                WorkoutExercise.exercise_id == exercise_id,
                WorkoutExercise.sets.any(WorkoutSet.done_at.is_not(None)),
            )
            .options(selectinload(WorkoutExercise.sets))
            .order_by(Workout.scheduled_on.desc(), Workout.id.desc(), WorkoutExercise.id)
            .limit(1)
        )
        if last:
            sets = [
                SetDone.model_construct(**{n: getattr(s, f"done_{n}") for n in SET_FIELDS})
                for s in last.sets
                if s.done_at is not None
            ]
            result.append(PreviousExercise(exercise_id=exercise_id, sets=sets))
    return result


def finish_workout(
    db: Session, access: PlanAccess, workout_id: int, data: WorkoutFinish
) -> Workout:
    workout = get_workout(db, access, workout_id, lock=True)
    if workout.status in (WorkoutStatus.done, WorkoutStatus.partial):
        raise conflict("Trening je već završen.")
    require_accepted(workout)
    sets = [s for item in workout.exercises for s in item.sets]
    if data.as_planned:
        # Dodatna serija uvek ima upis, pa ovde ostaju samo planirane
        for row in sets:
            if row.done_at is None:
                for name in SET_FIELDS:
                    setattr(row, f"done_{name}", getattr(row, f"planned_{name}"))
                row.done_at = datetime.now(TIMEZONE)
    if all(row.done_at is None for row in sets):
        raise conflict("Upiši bar jednu urađenu seriju.")
    if workout.status == WorkoutStatus.planned:
        _start(workout)
    _set_status(workout)
    workout.finished_at = func.now()
    workout.feeling = data.feeling
    workout.user_note = data.user_note
    notifications.tell_trainer(db, access.owner, "trening_zavrsen", "Završen trening")
    db.commit()
    return workout


# ---------- PRIKAZ ----------


def _card_fields(workout: Workout) -> dict:
    sets = [s for item in workout.exercises for s in item.sets]
    missed = workout.status == WorkoutStatus.planned and workout.scheduled_on < today()
    names = set(WorkoutCard.model_fields) - {"status", "sets_planned", "sets_done", "by_trainer"}
    return {name: getattr(workout, name) for name in names} | {
        "status": WorkoutStatus.missed if missed else workout.status,
        "sets_planned": len(sets),
        "sets_done": sum(s.done_at is not None for s in sets),
        "by_trainer": workout.created_by not in (None, workout.user_id),
    }


def to_workout_out(workout: Workout) -> WorkoutOut:
    return WorkoutOut(
        **_card_fields(workout),
        started_at=workout.started_at,
        finished_at=workout.finished_at,
        feeling=workout.feeling,
        user_note=workout.user_note,
        exercises=[WorkoutExerciseOut.model_validate(item) for item in workout.exercises],
    )


def list_workouts(
    db: Session, access: PlanAccess, first: date, last: date, proposed: bool = False
) -> list[WorkoutCard]:
    """Treninzi od prvog do poslednjeg dana, za mesečni kalendar i pregled.

    proposed: i predlozi trenera koji čekaju odgovor. Bez toga se nigde ne računaju kao plan.
    """
    if not 0 <= (last - first).days <= MAX_RANGE_DAYS:
        raise HTTPException(
            status.HTTP_422_UNPROCESSABLE_CONTENT,
            f"Period mora imati od 1 do {MAX_RANGE_DAYS} dana.",
        )
    shown = Workout.status != WorkoutStatus.proposed
    if proposed:
        # Predlog na koji niko nije odgovorio nestaje kad mu prođe dan
        shown = or_(shown, Workout.scheduled_on >= today())
    workouts = db.scalars(
        select(Workout)
        .where(
            Workout.user_id == access.owner.id,
            Workout.scheduled_on.between(first, last),
            shown,
        )
        .options(selectinload(Workout.exercises).selectinload(WorkoutExercise.sets))
        .order_by(Workout.scheduled_on, Workout.scheduled_time.nulls_last(), Workout.id)
    )
    return [WorkoutCard(**_card_fields(w)) for w in workouts]


def get_totals(db: Session, access: PlanAccess) -> WorkoutTotals:
    done, first_on = db.execute(
        select(func.count(), func.min(Workout.scheduled_on)).where(
            Workout.user_id == access.owner.id,
            Workout.status.in_([WorkoutStatus.done, WorkoutStatus.partial]),
        )
    ).one()
    return WorkoutTotals(done=done, first_on=first_on)


def get_week(db: Session, access: PlanAccess, day: date) -> WeekOut:
    monday = day - timedelta(days=day.weekday())
    sunday = monday + timedelta(days=6)
    cards = list_workouts(db, access, monday, sunday)
    sets_planned = sum(c.sets_planned for c in cards)
    sets_done = sum(c.sets_done for c in cards)
    days = [monday + timedelta(days=i) for i in range(7)]
    return WeekOut(
        starts_on=monday,
        ends_on=sunday,
        workouts_planned=len(cards),
        workouts_done=sum(c.status in (WorkoutStatus.done, WorkoutStatus.partial) for c in cards),
        sets_planned=sets_planned,
        sets_done=sets_done,
        completion_pct=round(sets_done / sets_planned * 100) if sets_planned else None,
        days=[DayOut(day=d, workouts=[c for c in cards if c.scheduled_on == d]) for d in days],
    )
