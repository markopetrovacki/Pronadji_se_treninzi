"""Vežbe i primeri šablona sajta. Pokreni sa: python -m app.seed_exercises

Može i više puta: dodaje samo ono što još ne postoji.
"""

from sqlalchemy import select

from app.database import SessionLocal
from app.models import Exercise, TemplateExercise, TemplateSet, WorkoutTemplate

# (naziv, mišićna grupa, mera, nivo)
EXERCISES = [
    ("Čučanj sa šipkom", "Noge", "reps", "intermediate"),
    ("Čučanj sopstvenom težinom", "Noge", "reps", "beginner"),
    ("Goblet čučanj", "Noge", "reps", "beginner"),
    ("Iskorak", "Noge", "reps", "beginner"),
    ("Bugarski čučanj", "Noge", "reps", "intermediate"),
    ("Leg press", "Noge", "reps", "beginner"),
    ("Nožna ekstenzija", "Noge", "reps", "beginner"),
    ("Nožna fleksija", "Zadnja loža", "reps", "beginner"),
    ("Rumunsko mrtvo dizanje", "Zadnja loža", "reps", "intermediate"),
    ("Mrtvo dizanje", "Leđa", "reps", "advanced"),
    ("Hip thrust", "Gluteus", "reps", "beginner"),
    ("Most za gluteus", "Gluteus", "reps", "beginner"),
    ("Podizanje na prste", "Listovi", "reps", "beginner"),
    ("Potisak sa grudi (bench press)", "Grudi", "reps", "intermediate"),
    ("Kosi potisak bučicama", "Grudi", "reps", "intermediate"),
    ("Razvlačenje bučicama", "Grudi", "reps", "intermediate"),
    ("Sklekovi", "Grudi", "reps", "beginner"),
    ("Sklekovi na kolenima", "Grudi", "reps", "beginner"),
    ("Propadanja na razboju", "Grudi", "reps", "intermediate"),
    ("Zgibovi", "Leđa", "reps", "intermediate"),
    ("Australijski zgibovi", "Leđa", "reps", "beginner"),
    ("Povlačenje na lat mašini", "Leđa", "reps", "beginner"),
    ("Veslanje sa šipkom", "Leđa", "reps", "intermediate"),
    ("Veslanje bučicom", "Leđa", "reps", "beginner"),
    ("Vojnički potisak", "Ramena", "reps", "intermediate"),
    ("Potisak bučicama za ramena", "Ramena", "reps", "beginner"),
    ("Lateralno podizanje", "Ramena", "reps", "beginner"),
    ("Biceps pregib bučicama", "Ruke", "reps", "beginner"),
    ("Triceps ekstenzija na sajli", "Ruke", "reps", "beginner"),
    ("Trbušnjaci", "Trbuh", "reps", "beginner"),
    ("Podizanje nogu u visu", "Trbuh", "reps", "intermediate"),
    ("Izdržaj (plank)", "Trbuh", "seconds", "beginner"),
    ("Bočni izdržaj", "Trbuh", "seconds", "beginner"),
    ("Vis na vratilu", "Leđa", "seconds", "beginner"),
    ("Preskakanje vijače", "Kondicija", "seconds", "beginner"),
    ("Burpee", "Celo telo", "reps", "intermediate"),
    ("Trčanje", "Kondicija", "distance", "beginner"),
    ("Trčanje na vreme", "Kondicija", "seconds", "beginner"),
    ("Hodanje", "Kondicija", "distance", "beginner"),
    ("Bicikl", "Kondicija", "distance", "beginner"),
]

# naziv -> (vrsta, mesto, trajanje, [(vežba, broj serija, vrednost serije, pauza)])
TEMPLATES = {
    "Celo telo kod kuće": (
        "strength", "home", 30,
        [
            ("Čučanj sopstvenom težinom", 3, {"reps": 12}, 60),
            ("Sklekovi na kolenima", 3, {"reps": 8}, 60),
            ("Most za gluteus", 3, {"reps": 12}, 60),
            ("Izdržaj (plank)", 3, {"seconds": 20}, 45),
        ],
    ),
    "Celo telo u teretani": (
        "strength", "gym", 50,
        [
            ("Leg press", 3, {"reps": 10}, 90),
            ("Povlačenje na lat mašini", 3, {"reps": 10}, 90),
            ("Potisak bučicama za ramena", 3, {"reps": 10}, 90),
            ("Hip thrust", 3, {"reps": 10}, 90),
            ("Izdržaj (plank)", 3, {"seconds": 30}, 60),
        ],
    ),
}  # fmt: skip


def main() -> None:
    with SessionLocal() as db:
        official = {
            e.name: e for e in db.scalars(select(Exercise).where(Exercise.is_official))
        }
        for name, group, measure, level in EXERCISES:
            if name not in official:
                official[name] = Exercise(
                    name=name, muscle_group=group, measure=measure, level=level, is_official=True
                )
                db.add(official[name])

        existing = set(
            db.scalars(select(WorkoutTemplate.name).where(WorkoutTemplate.owner_id.is_(None)))
        )
        for name, (kind, place, minutes, items) in TEMPLATES.items():
            if name in existing:
                continue
            db.add(
                WorkoutTemplate(
                    name=name,
                    type=kind,
                    place=place,
                    duration_min=minutes,
                    exercises=[
                        TemplateExercise(
                            exercise=official[exercise],
                            position=position,
                            rest_seconds=rest,
                            sets=[TemplateSet(set_number=n, **values) for n in range(1, count + 1)],
                        )
                        for position, (exercise, count, values, rest) in enumerate(items, start=1)
                    ],
                )
            )
        db.commit()
    print("Vežbe i šabloni su upisani.")


if __name__ == "__main__":
    main()
