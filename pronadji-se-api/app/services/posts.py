"""Čitanje i čuvanje blog postova."""

import math
import re
import unicodedata

from fastapi import HTTPException, status
from sqlalchemy import delete, exists, func, or_, select, tuple_
from sqlalchemy.dialects.postgresql import insert
from sqlalchemy.exc import IntegrityError
from sqlalchemy.orm import Session

from app.models import Post, PostCategory, PostStatus, PostTag, SavedPost, Tag, User
from app.schemas.content import (
    AuthorOut,
    CategoryOut,
    EditorPostOut,
    PostCard,
    PostCreate,
    PostPage,
    PostUpdate,
)
from app.services import images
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


def with_tag(name: str):
    """Uslov za upit: objava ima ovaj tag."""
    return Post.id.in_(
        select(PostTag.post_id)
        .join(Tag, Tag.id == PostTag.tag_id)
        .where(func.lower(Tag.name) == name.lower())
    )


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


def uploaded_images(post: Post) -> set[str]:
    """Slike koje su dodate za objave, a koriste se u ovoj: glavna slika i slike u tekstu."""
    text = f"{post.cover_url or ''} {post.body or ''}"
    start = "|".join(re.escape(f"{url}{images.POSTS}/") for url in (images.PUBLIC_URL, images.LOCAL_URL))
    return set(re.findall(rf"(?:{start})[\w-]+\.webp", text))


def remove_unused(db: Session, urls: set[str]) -> None:
    """Briše slike koje više nijedna objava ne koristi. Poziva se posle čuvanja u bazi."""
    for url in urls:
        used = select(
            exists().where(or_(Post.cover_url == url, Post.body.contains(url, autoescape=True)))
        )
        if not db.scalar(used):
            images.remove(url)


def save_post(
    db: Session, data: PostCreate | PostUpdate, author: User, post: Post | None = None
) -> Post:
    changes = data.model_dump(exclude_unset=post is not None)
    tags = changes.pop("tags", None)
    if "category_id" in changes and db.get(PostCategory, changes["category_id"]) is None:
        raise HTTPException(status.HTTP_404_NOT_FOUND, "Kategorija ne postoji.")

    before = uploaded_images(post) if post else set()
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
    remove_unused(db, before - uploaded_images(post))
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
    tags: dict[int, list[str]] = {p.id: [] for p in posts}
    for post_id, name in db.execute(
        select(PostTag.post_id, Tag.name)
        .join(Tag, Tag.id == PostTag.tag_id)
        .where(PostTag.post_id.in_(tags))
        .order_by(Tag.name)
    ):
        tags[post_id].append(name)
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
            tags=tags[p.id],
        )
        for p in posts
    ]


def _neighbour(db: Session, post: Post, newer: bool) -> Post | None:
    """Prva novija ili starija objava iz iste kategorije."""
    position = tuple_(Post.published_at, Post.id)
    here = (post.published_at, post.id)
    query = select(Post).where(is_public(), Post.category_id == post.category_id)
    if newer:
        query = query.where(position > here).order_by(Post.published_at, Post.id)
    else:
        query = query.where(position < here).order_by(Post.published_at.desc(), Post.id.desc())
    return db.scalar(query.limit(1))


def _related(db: Session, post: Post, limit: int = 3) -> list[Post]:
    """Prvo objave sa najviše istih tagova, pa iste kategorije, pa najnovije."""
    own_tags = select(PostTag.tag_id).where(PostTag.post_id == post.id)
    shared = (
        select(func.count())
        .where(PostTag.post_id == Post.id, PostTag.tag_id.in_(own_tags))
        .correlate(Post)
        .scalar_subquery()
    )
    same_category = Post.category_id == post.category_id
    return db.scalars(
        select(Post)
        .where(is_public(), Post.id != post.id, same_category | (shared > 0))
        .order_by(same_category.desc(), shared.desc(), Post.published_at.desc())
        .limit(limit)
    ).all()


def _author(db: Session, post: Post) -> AuthorOut | None:
    user = db.get(User, post.author_id) if post.author_id else None
    if user is None:
        return None
    trainer = user.trainer_profile
    public = trainer is not None and trainer.is_published and user.is_active
    return AuthorOut(
        name=full_name(user),
        avatar_url=user.profile.avatar_url if public and user.profile else None,
        trainer_id=trainer.id if public else None,
        bio=trainer.bio if public else None,
    )


def to_post_page(db: Session, post: Post, user: User | None) -> PostPage:
    saved = user is not None and db.scalar(
        select(exists().where(SavedPost.user_id == user.id, SavedPost.post_id == post.id))
    )
    return PostPage(
        **to_cards(db, [post])[0].model_dump(),
        body=post.body,
        author_details=_author(db, post),
        is_saved=saved,
        previous=_neighbour(db, post, newer=False),
        next=_neighbour(db, post, newer=True),
        related=to_cards(db, _related(db, post)),
    )


def to_editor_out(db: Session, post: Post) -> EditorPostOut:
    return EditorPostOut(
        **to_cards(db, [post])[0].model_dump(), body=post.body, status=post.status
    )
