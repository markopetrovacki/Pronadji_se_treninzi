"""Blog: javne stranice, sačuvani postovi i pisanje."""

from typing import Annotated

from fastapi import APIRouter, HTTPException, Query, status
from sqlalchemy import delete, func, or_, select
from sqlalchemy.dialects.postgresql import insert

from app.dependencies import CurrentEditor, CurrentUser, DbSession
from app.models import Post, PostCategory, PostTag, SavedPost, Tag, User
from app.schemas.content import (
    CategoryOut,
    EditorPostOut,
    PostCard,
    PostCreate,
    PostOut,
    PostUpdate,
)
from app.services.posts import is_public, save_post, to_cards, to_editor_out, to_post_out

router = APIRouter(tags=["Blog"])
editor = APIRouter(prefix="/editor/posts", tags=["Pisanje bloga"])

Limit = Annotated[int, Query(ge=1, le=50)]
Offset = Annotated[int, Query(ge=0)]


@router.get("/post-categories")
def list_categories(db: DbSession) -> list[CategoryOut]:
    return db.scalars(select(PostCategory).order_by(PostCategory.id)).all()


@router.get("/posts")
def list_posts(
    db: DbSession,
    category: Annotated[str | None, Query(description="slug kategorije")] = None,
    tag: str | None = None,
    search: Annotated[str | None, Query(max_length=80)] = None,
    featured: bool | None = None,
    limit: Limit = 12,
    offset: Offset = 0,
) -> list[PostCard]:
    query = select(Post).where(is_public())
    if category:
        query = query.join(PostCategory, PostCategory.id == Post.category_id).where(
            PostCategory.slug == category
        )
    if tag:
        with_tag = (
            select(PostTag.post_id)
            .join(Tag, Tag.id == PostTag.tag_id)
            .where(func.lower(Tag.name) == tag.lower())
        )
        query = query.where(Post.id.in_(with_tag))
    if search and (words := search.strip()):
        query = query.where(
            or_(
                column.icontains(words, autoescape=True)
                for column in (Post.title, Post.excerpt, Post.body)
            )
        )
    if featured is not None:
        query = query.where(Post.is_featured == featured)
    query = query.order_by(Post.published_at.desc(), Post.id.desc()).limit(limit).offset(offset)
    return to_cards(db, db.scalars(query).all())


@router.get("/posts/{slug}")
def read_post(slug: str, db: DbSession) -> PostOut:
    post = db.scalar(select(Post).where(Post.slug == slug, is_public()))
    if post is None:
        raise HTTPException(status.HTTP_404_NOT_FOUND, "Objava ne postoji.")
    return to_post_out(db, post)


@router.get("/saved-posts")
def list_saved(
    user: CurrentUser, db: DbSession, limit: Limit = 12, offset: Offset = 0
) -> list[PostCard]:
    posts = db.scalars(
        select(Post)
        .join(SavedPost, SavedPost.post_id == Post.id)
        .where(SavedPost.user_id == user.id, is_public())
        .order_by(SavedPost.created_at.desc())
        .limit(limit)
        .offset(offset)
    ).all()
    return to_cards(db, posts)


@router.put("/saved-posts/{post_id}", status_code=status.HTTP_204_NO_CONTENT)
def save_for_later(post_id: int, user: CurrentUser, db: DbSession) -> None:
    if db.scalar(select(Post.id).where(Post.id == post_id, is_public())) is None:
        raise HTTPException(status.HTTP_404_NOT_FOUND, "Objava ne postoji.")
    db.execute(
        insert(SavedPost).values(user_id=user.id, post_id=post_id).on_conflict_do_nothing()
    )
    db.commit()


@router.delete("/saved-posts/{post_id}", status_code=status.HTTP_204_NO_CONTENT)
def remove_saved(post_id: int, user: CurrentUser, db: DbSession) -> None:
    db.execute(
        delete(SavedPost).where(SavedPost.user_id == user.id, SavedPost.post_id == post_id)
    )
    db.commit()


# ---------- PISANJE: administrator i osobe kojima je dao pravo ----------


def get_editable(db: DbSession, user: User, post_id: int) -> Post:
    """Autor menja samo svoje objave, a administrator sve."""
    post = db.get(Post, post_id)
    if post is None or not (user.is_staff or post.author_id == user.id):
        raise HTTPException(status.HTTP_404_NOT_FOUND, "Objava ne postoji.")
    return post


@editor.get("")
def list_editable(
    user: CurrentEditor, db: DbSession, limit: Limit = 20, offset: Offset = 0
) -> list[EditorPostOut]:
    query = select(Post)
    if not user.is_staff:
        query = query.where(Post.author_id == user.id)
    posts = db.scalars(query.order_by(Post.id.desc()).limit(limit).offset(offset)).all()
    return [to_editor_out(db, post) for post in posts]


@editor.post("", status_code=status.HTTP_201_CREATED)
def create_post(data: PostCreate, user: CurrentEditor, db: DbSession) -> EditorPostOut:
    return to_editor_out(db, save_post(db, data, user))


@editor.get("/{post_id}")
def get_post(post_id: int, user: CurrentEditor, db: DbSession) -> EditorPostOut:
    return to_editor_out(db, get_editable(db, user, post_id))


@editor.patch("/{post_id}")
def update_post(
    post_id: int, data: PostUpdate, user: CurrentEditor, db: DbSession
) -> EditorPostOut:
    return to_editor_out(db, save_post(db, data, user, get_editable(db, user, post_id)))


@editor.delete("/{post_id}", status_code=status.HTTP_204_NO_CONTENT)
def delete_post(post_id: int, user: CurrentEditor, db: DbSession) -> None:
    db.delete(get_editable(db, user, post_id))
    db.commit()
