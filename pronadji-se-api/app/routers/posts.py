"""Blog: javne stranice, sačuvani postovi i pisanje."""

import enum
from typing import Annotated

from fastapi import APIRouter, HTTPException, Query, status
from sqlalchemy import delete, func, select
from sqlalchemy.dialects.postgresql import insert

from app.dependencies import CurrentEditor, CurrentUser, DbSession, OptionalUser, Upload
from app.models import Post, PostCategory, PostStatus, PostTag, SavedPost, Tag, User
from app.schemas.content import (
    CategoryOut,
    EditorPostOut,
    ImageOut,
    PostCard,
    PostCreate,
    PostList,
    PostPage,
    PostUpdate,
)
from app.services import images, limits
from app.services.posts import (
    is_public,
    remove_unused,
    save_post,
    to_cards,
    to_editor_out,
    to_post_page,
    uploaded_images,
    with_tag,
)
from app.services.search import has_word

router = APIRouter(tags=["Blog"])
editor = APIRouter(prefix="/editor/posts", tags=["Pisanje bloga"])

Limit = Annotated[int, Query(ge=1, le=50)]
Offset = Annotated[int, Query(ge=0)]


@router.get("/post-categories")
def list_categories(db: DbSession) -> list[CategoryOut]:
    return db.scalars(select(PostCategory).order_by(PostCategory.id)).all()


class PostSort(str, enum.Enum):
    newest = "newest"
    oldest = "oldest"


@router.get("/posts")
def list_posts(
    db: DbSession,
    category: Annotated[str | None, Query(description="slug kategorije")] = None,
    tag: str | None = None,
    search: Annotated[str | None, Query(max_length=80)] = None,
    title_only: Annotated[bool, Query(description="traži samo u naslovu")] = False,
    featured: bool | None = None,
    sort: PostSort = PostSort.newest,
    limit: Limit = 12,
    offset: Offset = 0,
) -> PostList:
    query = select(Post).where(is_public())
    if category:
        query = query.join(PostCategory, PostCategory.id == Post.category_id).where(
            PostCategory.slug == category
        )
    if tag:
        query = query.where(with_tag(tag))
    for word in (search or "").split():
        if title_only:
            query = query.where(has_word(word, Post.title))
            continue
        tags = (
            select(func.string_agg(Tag.name, " "))
            .join(PostTag, PostTag.tag_id == Tag.id)
            .where(PostTag.post_id == Post.id)
            .scalar_subquery()
        )
        query = query.where(has_word(word, Post.title, Post.excerpt, Post.body, tags))
    if featured is not None:
        query = query.where(Post.is_featured == featured)
    total = db.scalar(select(func.count()).select_from(query.subquery()))
    order = (Post.published_at.desc(), Post.id.desc())
    if sort == PostSort.oldest:
        order = (Post.published_at, Post.id)
    posts = db.scalars(query.order_by(*order).limit(limit).offset(offset)).all()
    return PostList(total=total, items=to_cards(db, posts))


@router.get("/posts/{slug}")
def read_post(slug: str, user: OptionalUser, db: DbSession) -> PostPage:
    post = db.scalar(select(Post).where(Post.slug == slug, is_public()))
    if post is None:
        raise HTTPException(status.HTTP_404_NOT_FOUND, "Objava ne postoji.")
    return to_post_page(db, post, user)


@router.get("/saved-posts")
def list_saved(
    user: CurrentUser,
    db: DbSession,
    limit: Annotated[int, Query(ge=1, le=200)] = 12,
    offset: Offset = 0,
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
    user: CurrentEditor,
    db: DbSession,
    post_status: Annotated[PostStatus | None, Query(alias="status")] = None,
    search: Annotated[str | None, Query(max_length=80)] = None,
    limit: Limit = 20,
    offset: Offset = 0,
) -> list[EditorPostOut]:
    query = select(Post)
    if post_status is not None:
        query = query.where(Post.status == post_status)
    for word in (search or "").split():
        query = query.where(has_word(word, Post.title, Post.excerpt))
    if not user.is_staff:
        query = query.where(Post.author_id == user.id)
    posts = db.scalars(query.order_by(Post.id.desc()).limit(limit).offset(offset)).all()
    return [to_editor_out(db, post) for post in posts]


@editor.post("", status_code=status.HTTP_201_CREATED)
def create_post(data: PostCreate, user: CurrentEditor, db: DbSession) -> EditorPostOut:
    return to_editor_out(db, save_post(db, data, user))


@editor.post("/images", status_code=status.HTTP_201_CREATED)
def add_post_image(user: CurrentEditor, data: Upload, db: DbSession) -> ImageOut:
    """Telo zahteva je sama slika. Vraća adresu, koja se upisuje u objavu."""
    limits.require(db, "post-image", str(user.id), limit=60, minutes=60)
    return ImageOut(url=images.save(data, images.POSTS))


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
    post = get_editable(db, user, post_id)
    used = uploaded_images(post)
    db.delete(post)
    db.commit()
    remove_unused(db, used)
