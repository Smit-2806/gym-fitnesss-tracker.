"""
SQLAlchemy engine + session factory.
The DATABASE_URL is read from the environment via Settings.
"""
from sqlalchemy import create_engine
from sqlalchemy.orm import sessionmaker, DeclarativeBase

from app.core.config import get_settings

settings = get_settings()

is_sqlite = settings.database_url.startswith("sqlite")
connect_args = {"check_same_thread": False} if is_sqlite else {}
engine_kwargs = {"pool_pre_ping": True}
if not is_sqlite:
    engine_kwargs.update({"pool_size": 10, "max_overflow": 20})

engine = create_engine(
    settings.database_url,
    connect_args=connect_args,
    **engine_kwargs,
)

SessionLocal = sessionmaker(
    bind=engine,
    autocommit=False,
    autoflush=False,
)

class Base(DeclarativeBase):
    """Shared declarative base for all ORM models."""
    pass

# Ensure schema exists on startup
Base.metadata.create_all(bind=engine)


# ── FastAPI dependency ──────────────────────────────────────────────────────
def get_db():
    """Yield a database session and close it after the request completes."""
    db = SessionLocal()
    try:
        yield db
    finally:
        db.close()
