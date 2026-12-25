"""Početni podaci. Pokreni sa: python -m app.seed (može i više puta, ne pravi duplikate)."""

from sqlalchemy.dialects.postgresql import insert

from app.database import SessionLocal
from app.models import City, Specialty

CITIES = [
    "Beograd", "Bor", "Čačak", "Jagodina", "Kikinda", "Kragujevac", "Kraljevo", "Kruševac",
    "Leskovac", "Loznica", "Niš", "Novi Pazar", "Novi Sad", "Pančevo", "Pirot", "Požarevac",
    "Prokuplje", "Smederevo", "Sombor", "Sremska Mitrovica", "Subotica", "Šabac", "Užice",
    "Valjevo", "Vranje", "Vršac", "Zaječar", "Zrenjanin",
]  # fmt: skip
SPECIALTIES = [
    "Funkcionalni trening", "Kućni trening", "Mobilnost", "Mršavljenje", "Mišićna masa",
    
"Početnici", "Rekreativci", "Snaga", "Street workout", "Trčanje",
]  # fmt: skip


def main() -> None:
    with SessionLocal() as db:
        db.execute(insert(City).on_conflict_do_nothing(), [{"name": name} for name in CITIES])
        db.execute(
            insert(Specialty).on_conflict_do_nothing(), [{"name": name} for name in SPECIALTIES]
        )
        db.commit()
    print("Gradovi i specijalnosti su upisani.")


if __name__ == "__main__":
    main()
