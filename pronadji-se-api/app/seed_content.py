"""Kategorije bloga i sprave u parkovima. Pokreni sa: python -m app.seed_content"""

from sqlalchemy.dialects.postgresql import insert

from app.database import SessionLocal
from app.models import Equipment, PostCategory

CATEGORIES = [
    ("Teretana", "teretana"),
    ("Kod kuće", "kod-kuce"),
    ("Street workout", "street-workout"),
    ("Trčanje", "trcanje"),
]
EQUIPMENT = [
    "Vratilo", "Razboj", "Ripstol", "Merdevine", "Karike", "Klupa za trbušnjake",
    "Niske šipke", "Stepenik", "Konopac", "Paralelke", "Monkey bars", "Klupa",
]  # fmt: skip


def main() -> None:
    with SessionLocal() as db:
        db.execute(
            insert(PostCategory).on_conflict_do_nothing(),
            [{"name": name, "slug": slug} for name, slug in CATEGORIES],
        )
        db.execute(insert(Equipment).on_conflict_do_nothing(), [{"name": n} for n in EQUIPMENT])
        db.commit()
    print("Kategorije i sprave su upisane.")


if __name__ == "__main__":
    main()
