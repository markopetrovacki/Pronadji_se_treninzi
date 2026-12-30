"""Podešavanja koja se čitaju iz .env fajla."""

import os

from dotenv import load_dotenv

load_dotenv()

# Tajni ključ kojim se potpisuje prijava. Nikad ga ne deli i ne stavljaj na GitHub.
SECRET_KEY = os.environ["SECRET_KEY"]
if len(SECRET_KEY) < 32:
    raise RuntimeError("SECRET_KEY u .env fajlu mora imati bar 32 znaka")

# Na pravom sajtu (HTTPS) mora biti true, a na tvom računaru false
COOKIE_SECURE = os.getenv("COOKIE_SECURE", "true").lower() == "true"

# Adresa frontenda kome je dozvoljeno da poziva ovaj API
FRONTEND_URL = os.getenv("FRONTEND_URL", "http://localhost:3000")

COOKIE_NAME = "access_token"
LOGIN_DAYS = 7

# Verzija uslova korišćenja i politike privatnosti koju korisnik prihvata
DOCUMENT_VERSION = "1.0"

# Najmlađi kome je dozvoljen nalog. Isti broj je i na sajtu (src/pages/Profile/personalForm.js).
MIN_AGE = 16

# Google prijava (podaci iz Google Cloud konzole)
GOOGLE_CLIENT_ID = os.environ["GOOGLE_CLIENT_ID"]
GOOGLE_CLIENT_SECRET = os.environ["GOOGLE_CLIENT_SECRET"]
# Mora biti potpuno ista adresa kao u Google konzoli
GOOGLE_REDIRECT_URI = os.getenv(
    "GOOGLE_REDIRECT_URI", "http://localhost:8000/auth/google/callback"
)

# COOKIE_SECURE=false koristi se samo na tvom računaru, pa po njemu znamo da li je ovo pravi sajt
IS_PRODUCTION = COOKIE_SECURE

# Slanje emailova. Dok je SMTP_HOST prazan, emailovi se ispisuju u terminalu.
SMTP_HOST = os.getenv("SMTP_HOST", "")
SMTP_PORT = int(os.getenv("SMTP_PORT", "587"))
SMTP_USER = os.getenv("SMTP_USER", "")
SMTP_PASSWORD = os.getenv("SMTP_PASSWORD", "")
EMAIL_FROM = os.getenv("EMAIL_FROM", "Pronađi se <no-reply@localhost>")
if IS_PRODUCTION and not SMTP_HOST:
    # Inače bi linkovi za novu lozinku završili u logovima servera
    raise RuntimeError("Na pravom sajtu mora biti podešen SMTP_HOST")

# Na ovu adresu stižu obaveštenja o novim parkovima, utiscima i pitanjima
ADMIN_EMAIL = os.getenv("ADMIN_EMAIL", "")

# Zaglavlje u kome hosting šalje pravu IP adresu posetioca. Podešava se tek pri objavljivanju.
CLIENT_IP_HEADER = os.getenv("CLIENT_IP_HEADER", "")
