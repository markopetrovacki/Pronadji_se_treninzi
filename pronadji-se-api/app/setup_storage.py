"""Pravi mesto za slike u Supabase Storage-u i proverava da li sve radi. Pokreće se jednom.

    python -m app.setup_storage
"""

import sys

import httpx2

from app.config import STORAGE_BUCKET, SUPABASE_URL
from app.services import images

TEST_FILE = "proba/proba.webp"


def main() -> None:
    if not images.USES_SUPABASE:
        sys.exit("Prvo upiši SUPABASE_URL i SUPABASE_SECRET_KEY.")
    if not SUPABASE_URL.startswith("https://"):
        sys.exit("SUPABASE_URL treba da izgleda ovako: https://nesto.supabase.co")
    bucket = f"{SUPABASE_URL}/storage/v1/bucket"
    # Slike su javne, ali dodavanje i brisanje radi samo backend sa tajnim ključem
    settings = {
        "public": True,
        "file_size_limit": 5 * 1024 * 1024,
        "allowed_mime_types": ["image/webp"],
    }
    try:
        with httpx2.Client(headers=images.storage_headers(), timeout=20) as client:
            found = client.get(f"{bucket}/{STORAGE_BUCKET}")
            if found.status_code in (401, 403):
                sys.exit("Supabase nije prihvatio ključ. Potreban je tajni ključ (sb_secret_...).")
            if found.is_success:
                answer = client.put(f"{bucket}/{STORAGE_BUCKET}", json=settings)
            else:
                answer = client.post(
                    bucket, json={"id": STORAGE_BUCKET, "name": STORAGE_BUCKET} | settings
                )
            if not answer.is_success:
                sys.exit(f"Bucket nije napravljen ({answer.status_code}): {answer.text}")
            # Proba: dodaj, otvori kao posetilac, obriši
            file = f"{SUPABASE_URL}/storage/v1/object/{STORAGE_BUCKET}/{TEST_FILE}"
            saved = client.post(
                file, content=b"proba", headers={"Content-Type": "image/webp", "x-upsert": "true"}
            )
            if not saved.is_success:
                sys.exit(f"Probna slika nije sačuvana ({saved.status_code}): {saved.text}")
            seen = httpx2.get(images.PUBLIC_URL + TEST_FILE, timeout=20)
            client.delete(file)
            if not seen.is_success:
                sys.exit("Slika je sačuvana, ali posetioci ne mogu da je vide. Bucket mora biti javan.")
    except httpx2.HTTPError as error:
        sys.exit(f"Supabase nije dostupan. Proveri SUPABASE_URL. ({error})")
    print(f"Mesto za slike „{STORAGE_BUCKET}“ je spremno: dodavanje, prikaz i brisanje rade.")


if __name__ == "__main__":
    main()
