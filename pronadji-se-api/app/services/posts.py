"""Čitanje i čuvanje blog postova."""

import math
import re
import unicodedata

from fastapi import HTTPException, status
from sqlalchemy import delete, func, select
from sqlalchemy.dialects.postgresql import insert
from sqlalchemy.exc import IntegrityError
from sqlalchemy.orm import Session

from app.models import Post, PostCategory, PostStatus, PostTag, Tag, User
from app.schemas.content import (
    CategoryOut,
    EditorPostOut,
    PostCard,
    PostCreate,
    PostOut,
    PostUpdate,
)
from app.services.notifications import full_name


def slugify(title: str) -> str:
    """„Vežbe za početnike“ -> „vezbe-za-pocetnike“"""
    value = title.lower().replace("đ", "dj")
    value = unicodedata.normalize("NFKD", value).encode("ascii", "ignore").decode()
    return re.sub(r"[^a-z0-9]+", "-", value).strip("-")[:180].strip("-") or "objava"


def _free_slug(db: Session, title: str) -> str:
    base = slugify(title)
    taken = set(db.scalars(select(Post.slug).where(Post.slug.startswith(base, autoescape=True))))
    slug, number = base, 2
    while slug in taken:
        slug, number = f"{base}-{number}", number + 1
    return slug


def is_public():
    """Uslov za upit: objavljeno, a zakazano vreme je prošlo."""
    return (Post.status == PostStatus.published) & (Post.published_at <= func.now())


def _set_tags(db: Session, post: Post, names: list[str]) -> None:
    unique: dict[str, str] = {}
    for name in names:
        unique.setdefault(name.lower(), name)  # „Snaga“ i „snaga“ su isti tag
    db.execute(delete(PostTag).where(PostTag.post_id == post.id))
    for key, name in unique.items():
        find = select(Tag.id).where(func.lower(Tag.name) == key).limit(1)
        tag_id = db.scalar(find)
        if tag_id is None:
            db.execute(insert(Tag).values(name=name).on_conflict_do_nothing())
            tag_id = db.scalar(find)
        db.add(PostTag(post_id=post.id, tag_id=tag_id))


def save_post(
    db: Session, data: PostCreate | PostUpdate, author: User, post: Post | None = None
) -> Post:
    changes = data.model_dump(exclude_unset=post is not None)
    tags = changes.pop("tags", None)
    if "category_id" in changes and db.get(PostCategory, changes["category_id"]) is None:
        raise HTTPException(status.HTTP_404_NOT_FOUND, "Kategorija ne postoji.")

    if post is None:
        post = Post(author_id=author.id, slug=_free_slug(db, data.title))
        db.add(post)
    elif "title" in changes and changes["title"] != post.title and post.published_at is None:
        # Adresa se menja samo dok post nikad nije objavljen, da se linkovi ne pokvare
        post.slug = _free_slug(db, changes["title"])
    for name, value in changes.items():
        setattr(post, name, value)
    if post.status == PostStatus.published and post.published_at is None:
        post.published_at = func.now()
    try:
        db.flush()
        if tags is not None:
            _set_tags(db, post, tags)
        db.commit()
    except IntegrityError:
        db.rollback()
        raise HTTPException(status.HTTP_409_CONFLICT, "Pokušaj ponovo, naslov je upravo zauzet.")
    return post


def to_cards(db: Session, posts: list[Post]) -> list[PostCard]:
    categories = {
        c.id: CategoryOut.model_validate(c)
        for c in db.scalars(
            select(PostCategory).where(PostCategory.id.in_({p.category_id for p in posts}))
        )
    }
    authors = {
        u.id: full_name(u)
        for u in db.scalars(select(User).where(User.id.in_({p.author_id for p in posts})))
    }
    return [
        PostCard(
            id=p.id,
            slug=p.slug,
            title=p.title,
            excerpt=p.excerpt,
            cover_url=p.cover_url,
            category=categories[p.category_id],
            author=authors.get(p.author_id),
            is_featured=p.is_featured,
            reading_minutes=max(1, math.ceil(len(p.body.split()) / 200)),
            published_at=p.published_at,
        )
        for p in posts
    ]


def _full_fields(db: Session, post: Post) -> dict:
    tags = db.scalars(
        select(Tag.name)
        .join(PostTag, PostTag.tag_id == Tag.id)
        .where(PostTag.post_id == post.id)
        .order_by(Tag.name)
    ).all()
    return to_cards(db, [post])[0].model_dump() | {"body": post.body, "tags": tags}


def to_post_out(db: Session, post: Post) -> PostOut:
    return PostOut(**_full_fields(db, post))


def to_editor_out(db: Session, post: Post) -> EditorPostOut:
    return EditorPostOut(**_full_fields(db, post), status=post.status)
