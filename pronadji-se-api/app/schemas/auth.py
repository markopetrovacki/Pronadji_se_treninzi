"""Oblik podataka koje rute za prijavu primaju i vraćaju."""

from typing import Annotated, Literal

from pydantic import AfterValidator, BaseModel, EmailStr, Field, StringConstraints

Email = Annotated[EmailStr, Field(max_length=254), AfterValidator(str.lower)]
Name = Annotated[str, StringConstraints(strip_whitespace=True, min_length=1, max_length=80)]
Password = Annotated[str, Field(min_length=8, max_length=128)]


class RegisterIn(BaseModel):
    email: Email
    password: Password
    first_name: Name
    last_name: Name
    # Moraju biti true, inače registracija ne prolazi
    accept_terms: Literal[True]
    accept_privacy: Literal[True]


class LoginIn(BaseModel):
    email: Email
    password: str = Field(max_length=128)


class UserOut(BaseModel):
    """Lozinka se namerno nikad ne vraća."""

    id: int
    email: str
    first_name: str
    last_name: str
    is_trainer: bool
    is_admin: bool
    can_write_posts: bool
    email_verified: bool


class SecurityOut(BaseModel):
    """Kako korisnik može da se prijavi."""

    has_password: bool
    google_connected: bool


class TokenIn(BaseModel):
    token: str = Field(max_length=2000)


class ForgotPasswordIn(BaseModel):
    email: Email


class ResetPasswordIn(TokenIn):
    password: Password


class ChangePasswordIn(BaseModel):
    current_password: str = Field(max_length=128)
    new_password: Password


class DeleteAccountIn(BaseModel):
    confirm_email: Email
    password: str | None = Field(None, max_length=128, description="Prazno samo za Google naloge")
