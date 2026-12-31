"""Oblik podataka za blog, parkove, utiske o sajtu i razgovor sa timom."""

from datetime import datetime
from decimal import Decimal
from typing import Annotated

from pydantic import AwareDatetime, BaseModel, ConfigDict, Field, StringConstraints

from app.models import PostStatus, ReviewStatus
from app.schemas.auth import Email
from app.schemas.trainers import text_field

# Dodata slika ili slika sa interneta (https://...), ili slika koja je već na sajtu (/slike/...).
# http://localhost su slike dodate dok sajt radi na tvom računaru.
ImageUrl = Annotated[
    str,
    StringConstraints(
        strip_whitespace=True,
        max_length=500,
        pattern=r"^(https://|/slike/|http://localhost:8000/uploads/)[^\s\"'<>]+$",
    ),
]


class NamedOut(BaseModel):
    model_config = ConfigDict(from_attributes=True)

    id: int
    name: str


class CategoryOut(NamedOut):
    slug: str


# ---------- BLOG ----------


class PostCreate(BaseModel):
    model_config = ConfigDict(extra="forbid")

    category_id: int
    title: text_field(200)
    excerpt: text_field(300) | None = None
    body: text_field(100_000) = Field(description="Tekst u Markdown formatu")
    cover_url: ImageUrl | None = None
    tags: list[text_field(60)] = Field(default_factory=list, max_length=10)
    status: PostStatus = PostStatus.draft
    published_at: AwareDatetime | None = Field(
        None, description="Datum u budućnosti zakazuje objavu. Prazno = odmah"
    )


class ImageOut(BaseModel):
    url: str


class PostUpdate(PostCreate):
    """Šalju se samo polja koja se menjaju."""

    category_id: int = None
    title: text_field(200) = None
    body: text_field(100_000) = None
    tags: list[text_field(60)] = Field(None, max_length=10)
    status: PostStatus = None


class PostCard(BaseModel):
    id: int
    slug: str
    title: str
    excerpt: str | None
    cover_url: str | None
    category: CategoryOut
    author: str | None
    is_featured: bool
    reading_minutes: int
    published_at: datetime | None
    tags: list[str]


class PostList(BaseModel):
    total: int
    items: list[PostCard]


class PostLink(BaseModel):
    model_config = ConfigDict(from_attributes=True)

    slug: str
    title: str


class AuthorOut(BaseModel):
    """trainer_id i bio postoje samo ako autor ima objavljen trenerski profil."""

    name: str
    avatar_url: str | None
    trainer_id: int | None
    bio: str | None


class PostPage(PostCard):
    body: str
    author_details: AuthorOut | None
    is_saved: bool
    previous: PostLink | None
    next: PostLink | None
    related: list[PostCard]


class EditorPostOut(PostCard):
    body: str
    status: PostStatus


class Featured(BaseModel):
    is_featured: bool


# ---------- PARKOVI ----------


class ParkIn(BaseModel):
    model_config = ConfigDict(extra="forbid")

    city_id: int
    name: text_field(160)
    address: text_field(200) | None = None
    latitude: Decimal | None = Field(None, ge=-90, le=90, decimal_places=6)
    longitude: Decimal | None = Field(None, ge=-180, le=180, decimal_places=6)
    surface: text_field(40) | None = None
    has_lighting: bool | None = None
    description: text_field(3000) | None = None
    equipment_ids: set[int] = Field(default_factory=set, max_length=30)


class ParkSuggestion(ParkIn):
    """Predlog korisnika: može odmah i da oceni park i upiše ime koje se prikazuje."""

    submitted_name: text_field(80) | None = None
    rating: int | None = Field(None, ge=1, le=5)


class ParkOut(BaseModel):
    id: int
    city: str
    name: str
    address: str | None
    latitude: float | None
    longitude: float | None
    surface: str | None
    has_lighting: bool | None
    description: str | None
    equipment: list[str]
    images: list[str]
    submitted_name: str | None
    rating: float | None
    rating_count: int
    my_rating: int | None = None
    status: ReviewStatus


class RatingIn(BaseModel):
    rating: int = Field(ge=1, le=5)


# ---------- UTISCI O SAJTU ----------


class FeedbackIn(BaseModel):
    model_config = ConfigDict(extra="forbid")

    name: text_field(80) | None = None
    email: Email
    topic: text_field(60)
    message: text_field(4000)


class FeedbackOut(BaseModel):
    model_config = ConfigDict(from_attributes=True)

    id: int
    name: str | None
    email: str
    topic: str
    message: str
    created_at: datetime


# ---------- RAZGOVOR SA TIMOM ----------


class SupportMessageOut(BaseModel):
    id: int
    body: str
    from_team: bool
    created_at: datetime
    read_at: datetime | None


class SupportConversationOut(BaseModel):
    id: int
    user_name: str
    user_email: str
    last_message: str
    last_message_at: datetime
    unread_count: int


# ---------- KORISNICI (admin) ----------


class AdminUserOut(BaseModel):
    model_config = ConfigDict(from_attributes=True)

    id: int
    email: str
    first_name: str
    last_name: str
    is_active: bool
    is_staff: bool
    can_write_posts: bool


class WritingRight(BaseModel):
    can_write_posts: bool


class CloseAccount(BaseModel):
    """Razlog stiže korisniku na email."""

    reason: text_field(1000)
