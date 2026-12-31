"""Slike koje korisnici dodaju: provera, smanjivanje i čuvanje.

Na pravom sajtu su u Supabase Storage-u, u folderima profili, parkovi i objave, a na tvom računaru u folderu
uploads. U bazi je samo adresa slike.
"""

import logging
import secrets
from io import BytesIO
from pathlib import Path

import httpx2
from fastapi import HTTPException, status
from PIL import Image, ImageOps, UnidentifiedImageError

from app.config import IS_PRODUCTION, STORAGE_BUCKET, SUPABASE_SECRET_KEY, SUPABASE_URL

logger = logging.getLogger("uvicorn.error")

PROFILES = "profili"
PARKS = "parkovi"
POSTS = "objave"

LOCAL_FOLDER = Path(__file__).resolve().parents[2] / "uploads"
LOCAL_URL = "http://localhost:8000/uploads/"
USES_SUPABASE = bool(SUPABASE_URL and SUPABASE_SECRET_KEY)
PUBLIC_URL = f"{SUPABASE_URL}/storage/v1/object/public/{STORAGE_BUCKET}/"

MAX_PIXELS = 40_000_000


def storage_headers() -> dict[str, str]:
    headers = {"apikey": SUPABASE_SECRET_KEY}
    if SUPABASE_SECRET_KEY.startswith("ey"):  # stari service_role ključ
        headers["Authorization"] = f"Bearer {SUPABASE_SECRET_KEY}"
    return headers


def _prepare(data: bytes, square: int | None, longest: int) -> bytes:
    """Pravi novu WebP sliku. Tako nestaju skriveni podaci iz fotografije, na primer mesto snimanja."""
    try:
        with Image.open(BytesIO(data), formats=("JPEG", "PNG", "WEBP")) as source:
            if source.width * source.height > MAX_PIXELS:
                raise ValueError("prevelika")
            image = ImageOps.exif_transpose(source).convert("RGB")
    except (UnidentifiedImageError, Image.DecompressionBombError, OSError, ValueError, SyntaxError):
        raise HTTPException(
            status.HTTP_422_UNPROCESSABLE_CONTENT,
            "Ovaj fajl ne možemo da pročitamo. Izaberi JPG, PNG ili WebP sliku.",
        )
    if square:
        image = ImageOps.fit(image, (square, square))
    else:
        image.thumbnail((longest, longest))
    result = BytesIO()
    image.save(result, "WEBP", quality=82)
    return result.getvalue()


def save(data: bytes, folder: str, *, square: int | None = None, longest: int = 1600) -> str:
    """Čuva sliku i vraća njenu adresu. Ime je nasumično, pa ne može da se pogodi."""
    content = _prepare(data, square, longest)
    name = f"{folder}/{secrets.token_urlsafe(18)}.webp"
    if USES_SUPABASE:
        upload(name, content)
        return PUBLIC_URL + name
    if IS_PRODUCTION:
        logger.error("SUPABASE_URL ili SUPABASE_SECRET_KEY nije upisan, pa slika nije sačuvana")
        raise HTTPException(
            status.HTTP_503_SERVICE_UNAVAILABLE, "Dodavanje slika trenutno ne radi. Probaj kasnije."
        )
    path = LOCAL_FOLDER / name
    path.parent.mkdir(parents=True, exist_ok=True)
    path.write_bytes(content)
    return LOCAL_URL + name


def upload(name: str, content: bytes) -> None:
    try:
        httpx2.post(
            f"{SUPABASE_URL}/storage/v1/object/{STORAGE_BUCKET}/{name}",
            content=content,
            headers=storage_headers()
            | {"Content-Type": "image/webp", "Cache-Control": "max-age=31536000"},
            timeout=20,
        ).raise_for_status()
    except httpx2.HTTPError:
        logger.exception("Slika nije sačuvana u Supabase Storage-u")
        raise HTTPException(
            status.HTTP_502_BAD_GATEWAY, "Slika nije sačuvana. Pokušaj ponovo za koji minut."
        )


def remove(url: str | None) -> None:
    """Briše sliku koju smo mi sačuvali. Tuđe adrese i slike iz dizajna (/slike/...) ne dira.
    Greška se samo upisuje u log, jer je u bazi slika već uklonjena."""
    if not url:
        return
    try:
        if USES_SUPABASE and url.startswith(PUBLIC_URL):
            httpx2.delete(
                f"{SUPABASE_URL}/storage/v1/object/{STORAGE_BUCKET}/{url.removeprefix(PUBLIC_URL)}",
                headers=storage_headers(),
                timeout=20,
            ).raise_for_status()
        elif url.startswith(LOCAL_URL):
            path = (LOCAL_FOLDER / url.removeprefix(LOCAL_URL)).resolve()
            if path.is_relative_to(LOCAL_FOLDER):
                path.unlink(missing_ok=True)
    except (httpx2.HTTPError, OSError):
        logger.exception("Slika nije obrisana: %s", url)
