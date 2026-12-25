"""Prijava preko Google naloga.

/auth/google/login                    dugme na stranici Prijava
/auth/google/login?accept_terms=true  dugme na stranici Registracija, uz prihvaćene uslove
/auth/google/link                     povezivanje Google-a sa nalogom na koji si prijavljen
/auth/google/callback                 ovde Google vraća korisnika, ne otvara se ručno
"""

from authlib.integrations.starlette_client import OAuth, OAuthError
from fastapi import APIRouter, Request
from fastapi.concurrency import run_in_threadpool
from fastapi.responses import RedirectResponse
from httpx2 import HTTPError
from joserfc.errors import JoseError

from app.config import (
    FRONTEND_URL,
    GOOGLE_CLIENT_ID,
    GOOGLE_CLIENT_SECRET,
    GOOGLE_REDIRECT_URI,
)
from app.dependencies import CurrentUser, DbSession
from app.routers.auth import set_login_cookie
from app.services.google import GoogleLoginError, link_google, login_with_google

router = APIRouter(prefix="/auth/google", tags=["Google prijava"])

oauth = OAuth()
oauth.register(
    name="google",
    client_id=GOOGLE_CLIENT_ID,
    client_secret=GOOGLE_CLIENT_SECRET,
    server_metadata_url="https://accounts.google.com/.well-known/openid-configuration",
    client_kwargs={"scope": "openid email profile", "code_challenge_method": "S256"},
)


def back_to_site(result: str) -> RedirectResponse:
    return RedirectResponse(f"{FRONTEND_URL}/?google={result}", status_code=303)


async def go_to_google(request: Request, intent: dict):
    # Pamtimo u potpisanom kolačiću zašto je korisnik krenuo na Google
    request.session.clear()
    request.session["intent"] = intent
    try:
        return await oauth.google.authorize_redirect(
            request, GOOGLE_REDIRECT_URI, prompt="select_account"
        )
    except HTTPError:
        return back_to_site("greska")


@router.get("/login")
async def google_login(request: Request, accept_terms: bool = False):
    return await go_to_google(request, {"accept_terms": accept_terms})


@router.get("/link")
async def google_link(request: Request, user: CurrentUser):
    return await go_to_google(request, {"link_user_id": user.id})


@router.get("/callback", include_in_schema=False)
async def google_callback(request: Request, db: DbSession):
    intent = request.session.get("intent", {})
    try:
        # Proverava da je odgovor stvarno od Google-a i da pripada ovom pokušaju prijave
        token = await oauth.google.authorize_access_token(request)
        info = token["userinfo"]
        if "link_user_id" in intent:
            user = await run_in_threadpool(link_google, db, intent["link_user_id"], info)
        else:
            user = await run_in_threadpool(
                login_with_google, db, info, intent.get("accept_terms", False)
            )
        response = back_to_site("uspeh")
        await run_in_threadpool(set_login_cookie, response, user)
        return response
    except GoogleLoginError as error:
        return back_to_site(error.code)
    except OAuthError as error:
        return back_to_site("otkazano" if error.error == "access_denied" else "greska")
    except (HTTPError, JoseError, KeyError, ValueError):
        return back_to_site("greska")
    finally:
        request.session.clear()
