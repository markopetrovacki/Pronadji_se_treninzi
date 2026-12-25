from fastapi import FastAPI, Request
from fastapi.exceptions import RequestValidationError
from fastapi.middleware.cors import CORSMiddleware
from fastapi.responses import JSONResponse
from sqlalchemy import text
from starlette.middleware.sessions import SessionMiddleware

from app.config import COOKIE_SECURE, FRONTEND_URL, IS_PRODUCTION, SECRET_KEY
from app.dependencies import DbSession
from app.routers import (
    account,
    admin,
    admin_content,
    appointments,
    auth,
    collaborations,
    exercises,
    goals,
    google,
    measurements,
    messages,
    notifications,
    parks,
    plans,
    posts,
    profile,
    reviews,
    suggested_plans,
    support,
    templates,
    trainer_clients,
    trainers,
)

# Na pravom sajtu se /docs ne prikazuje
hidden = {"docs_url": None, "redoc_url": None, "openapi_url": None} if IS_PRODUCTION else {}
app = FastAPI(title="Pronađi se API", **hidden)


@app.exception_handler(RequestValidationError)
def validation_error(request: Request, error: RequestValidationError) -> JSONResponse:
    """Vraća šta nije u redu, ali ne i poslate vrednosti (među njima može biti lozinka)."""
    detail = [
        {"type": e["type"], "loc": e["loc"], "msg": e["msg"].removeprefix("Value error, ")}
        for e in error.errors()
    ]
    return JSONResponse({"detail": detail}, status_code=422)


@app.middleware("http")
async def security_headers(request: Request, call_next):
    response = await call_next(request)
    response.headers["X-Content-Type-Options"] = "nosniff"
    response.headers["X-Frame-Options"] = "DENY"
    response.headers["Referrer-Policy"] = "no-referrer"
    # Lični podaci ne ostaju sačuvani u browseru ili na putu do njega
    response.headers["Cache-Control"] = "no-store"
    if IS_PRODUCTION:
        response.headers["Strict-Transport-Security"] = "max-age=31536000"
    return response


app.add_middleware(
    CORSMiddleware,
    allow_origins=[FRONTEND_URL],
    allow_credentials=True,
    allow_methods=["*"],
    allow_headers=["*"],
)

# Kratkotrajni kolačić koji se koristi samo dok traje odlazak na Google i povratak
app.add_middleware(
    SessionMiddleware,
    secret_key=SECRET_KEY,
    session_cookie="google_login",
    max_age=10 * 60,
    same_site="lax",
    https_only=COOKIE_SECURE,
)

app.include_router(auth.router)
app.include_router(account.router)
app.include_router(google.router)
app.include_router(profile.router)
app.include_router(measurements.router)
app.include_router(trainers.public)
app.include_router(trainers.own)
app.include_router(collaborations.router)
app.include_router(trainer_clients.router)
app.include_router(exercises.router)
app.include_router(templates.router)
app.include_router(plans.router)
app.include_router(plans.trainer_router)
app.include_router(messages.router)
app.include_router(notifications.router)
app.include_router(goals.router)
app.include_router(appointments.router)
app.include_router(suggested_plans.router)
app.include_router(reviews.router)
app.include_router(posts.router)
app.include_router(posts.editor)
app.include_router(parks.router)
app.include_router(support.router)
app.include_router(admin.router)
app.include_router(admin_content.router)


@app.get("/health", tags=["Sistem"])
def health(db: DbSession):
    db.execute(text("SELECT 1"))
    return {"status": "ok"}
