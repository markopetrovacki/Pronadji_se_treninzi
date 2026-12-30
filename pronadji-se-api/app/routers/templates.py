"""Šabloni treninga: Push, Pull, Legs... (stranica Moji treninzi)."""

from fastapi import APIRouter, HTTPException, status
from sqlalchemy import func, or_, select
from sqlalchemy.exc import IntegrityError
from sqlalchemy.orm import selectinload

from app.dependencies import CurrentUser, DbSession
from app.models import HiddenTemplate, TemplateExercise, TemplateSet, User, WorkoutTemplate
from app.schemas.exercises import (
    TemplateCard,
    TemplateExerciseOut,
    TemplateIn,
    TemplateOut,
)
from app.services.exercises import check_set, load_exercises

router = APIRouter(prefix="/templates", tags=["Šabloni treninga"])

MAX_TEMPLATES = 100


def get_template(db: DbSession, user: User, template_id: int, own: bool) -> WorkoutTemplate:
    """Sa own=True propušta samo korisnikove šablone, inače i gotove šablone sajta."""
    allowed = WorkoutTemplate.owner_id == user.id
    if not own:
        allowed = or_(allowed, WorkoutTemplate.owner_id.is_(None))
    template = db.scalar(
        select(WorkoutTemplate)
        .where(WorkoutTemplate.id == template_id, allowed)
        .options(
            selectinload(WorkoutTemplate.exercises).selectinload(TemplateExercise.sets),
            selectinload(WorkoutTemplate.exercises).joinedload(TemplateExercise.exercise),
        )
    )
    if template is None:
        raise HTTPException(status.HTTP_404_NOT_FOUND, "Šablon ne postoji.")
    return template


def build_exercises(db: DbSession, user: User, data: TemplateIn) -> list[TemplateExercise]:
    exercises = load_exercises(db, (item.exercise_id for item in data.exercises), user.id)
    result = []
    for position, item in enumerate(data.exercises, start=1):
        exercise = exercises[item.exercise_id]
        sets = []
        for number, values in enumerate(item.sets, start=1):
            check_set(exercise, values.model_dump())
            sets.append(TemplateSet(set_number=number, **values.model_dump()))
        result.append(
            TemplateExercise(
                exercise=exercise,
                position=position,
                rest_seconds=item.rest_seconds,
                note=item.note,
                sets=sets,
            )
        )
    return result


def check_limit(db: DbSession, user: User) -> None:
    count = db.scalar(
        select(func.count())
        .select_from(WorkoutTemplate)
        .where(WorkoutTemplate.owner_id == user.id)
    )
    if count >= MAX_TEMPLATES:
        raise HTTPException(
            status.HTTP_409_CONFLICT, f"Možeš imati najviše {MAX_TEMPLATES} šablona."
        )


def to_template_out(template: WorkoutTemplate) -> TemplateOut:
    return TemplateOut(
        id=template.id,
        name=template.name,
        type=template.type,
        place=template.place,
        duration_min=template.duration_min,
        note=template.note,
        is_official=template.owner_id is None,
        created_at=template.created_at,
        exercises=[TemplateExerciseOut.model_validate(e) for e in template.exercises],
    )


@router.get("")
def list_templates(user: CurrentUser, db: DbSession) -> list[TemplateCard]:
    """Prvo korisnikovi šabloni, pa gotovi šabloni sajta."""
    exercise_count = (
        select(func.count())
        .select_from(TemplateExercise)
        .where(TemplateExercise.template_id == WorkoutTemplate.id)
        .scalar_subquery()
    )
    hidden = select(HiddenTemplate.template_id).where(HiddenTemplate.user_id == user.id)
    rows = db.execute(
        select(WorkoutTemplate, exercise_count)
        .where(
            or_(WorkoutTemplate.owner_id == user.id, WorkoutTemplate.owner_id.is_(None)),
            WorkoutTemplate.id.not_in(hidden),
        )
        .order_by(WorkoutTemplate.owner_id.is_(None), WorkoutTemplate.name, WorkoutTemplate.id)
    )
    return [
        TemplateCard(
            id=template.id,
            name=template.name,
            type=template.type,
            place=template.place,
            duration_min=template.duration_min,
            is_official=template.owner_id is None,
            exercise_count=count,
            created_at=template.created_at,
        )
        for template, count in rows
    ]


@router.get("/{template_id}")
def read_template(template_id: int, user: CurrentUser, db: DbSession) -> TemplateOut:
    return to_template_out(get_template(db, user, template_id, own=False))


@router.post("", status_code=status.HTTP_201_CREATED)
def create_template(data: TemplateIn, user: CurrentUser, db: DbSession) -> TemplateOut:
    check_limit(db, user)
    template = WorkoutTemplate(
        owner_id=user.id,
        **data.model_dump(exclude={"exercises"}),
        exercises=build_exercises(db, user, data),
    )
    db.add(template)
    db.commit()
    return to_template_out(template)


@router.put("/{template_id}")
def replace_template(
    template_id: int, data: TemplateIn, user: CurrentUser, db: DbSession
) -> TemplateOut:
    """Čuva ceo šablon iz editora: ono što nije poslato se briše."""
    template = get_template(db, user, template_id, own=True)
    new_exercises = build_exercises(db, user, data)
    for name, value in data.model_dump(exclude={"exercises"}).items():
        setattr(template, name, value)
    template.exercises = new_exercises
    db.commit()
    return to_template_out(template)


@router.post("/{template_id}/copy", status_code=status.HTTP_201_CREATED)
def copy_template(template_id: int, user: CurrentUser, db: DbSession) -> TemplateOut:
    """Pravi korisnikovu kopiju, na primer gotovog šablona sajta, koju može da menja."""
    check_limit(db, user)
    source = get_template(db, user, template_id, own=False)
    copy = WorkoutTemplate(
        owner_id=user.id,
        name=source.name,
        type=source.type,
        place=source.place,
        duration_min=source.duration_min,
        note=source.note,
        exercises=[
            TemplateExercise(
                exercise=item.exercise,
                position=item.position,
                rest_seconds=item.rest_seconds,
                note=item.note,
                sets=[
                    TemplateSet(
                        set_number=s.set_number,
                        reps=s.reps,
                        weight_kg=s.weight_kg,
                        seconds=s.seconds,
                        distance_m=s.distance_m,
                    )
                    for s in item.sets
                ],
            )
            for item in source.exercises
        ],
    )
    db.add(copy)
    db.commit()
    return to_template_out(copy)


@router.delete("/{template_id}", status_code=status.HTTP_204_NO_CONTENT)
def delete_template(template_id: int, user: CurrentUser, db: DbSession) -> None:
    """Treninzi koji su već napravljeni iz ovog šablona ostaju.

    Gotov trening sajta je zajednički, pa se sklanja samo iz liste ovog korisnika.
    """
    template = get_template(db, user, template_id, own=False)
    if template.owner_id is None:
        db.merge(HiddenTemplate(user_id=user.id, template_id=template.id))
    else:
        db.delete(template)
    try:
        db.commit()
    except IntegrityError:
        db.rollback()
        raise HTTPException(status.HTTP_409_CONFLICT, "Šablon se koristi u gotovom planu.")
