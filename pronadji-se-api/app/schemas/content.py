"""Oblik podataka za blog, parkove, utiske o sajtu i razgovor sa timom."""

from datetime import datetime
from decimal import Decimal
from typing import Annotated

from pydantic import AwareDatetime, BaseModel, ConfigDict, Field, StringConstraints

from app.models import PostStatus, ReviewStatus
from app.schemas.auth import Email
from app.schemas.trainers import text_field

ImageUrl = Annotated[
    str, StringConstraints(strip_whitespace=True, max_length=500, pattern=r"^https://[^\s\"'<>]+$")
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


class PostOut(PostCard):
    body: str
    tags: list[str]


class EditorPostOut(PostOut):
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
    rating: float | None
    rating_count: int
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
