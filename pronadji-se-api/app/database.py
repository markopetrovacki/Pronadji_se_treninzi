import os

from dotenv import load_dotenv
from sqlalchemy import URL, create_engine, make_url
from sqlalchemy.orm import DeclarativeBase, sessionmaker

load_dotenv()


def _read_url(text: str) -> URL:
    """Prihvata i adresu kopiranu sa Supabase-a: postgresql://... ili postgres://..."""
    url = make_url(text.strip())
    if url.drivername in ("postgres", "postgresql"):
        url = url.set(drivername="postgresql+psycopg")
    # Baza na internetu: veza mora da bude šifrovana
    if url.host not in LOCAL_HOSTS and "sslmode" not in url.query:
        url = url.update_query_dict({"sslmode": "require"})
    return url


LOCAL_HOSTS = (None, "", "localhost", "127.0.0.1", "::1")
DATABASE_URL = _read_url(os.environ["DATABASE_URL"])
# Test podaci smeju samo u bazu na tvom računaru
IS_LOCAL_DATABASE = DATABASE_URL.host in LOCAL_HOSTS

engine = create_engine(
    DATABASE_URL,
    # Supabase preko porta 6543 ne podržava „prepared statements“
    connect_args={"prepare_threshold": None},
    # Veza koju je server u međuvremenu zatvorio zamenjuje se novom, bez greške za korisnika
    pool_pre_ping=True,
    pool_recycle=300,
    pool_size=3,
    max_overflow=7,
)
SessionLocal = sessionmaker(bind=engine)


class Base(DeclarativeBase):
    pass


def get_db():
    db = SessionLocal()
    try:
        yield db
    finally:
        db.close()
