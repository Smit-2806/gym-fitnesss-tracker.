"""
Alembic environment configuration.

Reads DATABASE_URL from the environment variable so that no credentials
are ever hardcoded.  Both online (live migration) and offline (SQL script)
modes are supported.
"""
import os
from logging.config import fileConfig

from sqlalchemy import engine_from_config, pool
from alembic import context

# ── Import your models so Alembic can autogenerate migrations ─────────────────
# This MUST happen before target_metadata is set.
from app.database import Base  # noqa: F401 — registers Base.metadata
import app.models  # noqa: F401 — registers all ORM model tables

# ── Alembic Config object ─────────────────────────────────────────────────────
config = context.config

# Override sqlalchemy.url with the environment variable (Docker / CI safe)
database_url = os.environ.get("DATABASE_URL")
if database_url:
    config.set_main_option("sqlalchemy.url", database_url)

# ── Python logging from alembic.ini ──────────────────────────────────────────
if config.config_file_name is not None:
    fileConfig(config.config_file_name)

# ── Target metadata for autogenerate ─────────────────────────────────────────
target_metadata = Base.metadata


# ── Offline migration (emit SQL script, no live DB connection) ────────────────
def run_migrations_offline() -> None:
    url = config.get_main_option("sqlalchemy.url")
    context.configure(
        url=url,
        target_metadata=target_metadata,
        literal_binds=True,
        dialect_opts={"paramstyle": "named"},
        compare_type=True,
    )
    with context.begin_transaction():
        context.run_migrations()


# ── Online migration (connect to live DB and run migrations) ──────────────────
def run_migrations_online() -> None:
    connectable = engine_from_config(
        config.get_section(config.config_ini_section, {}),
        prefix="sqlalchemy.",
        poolclass=pool.NullPool,
    )
    with connectable.connect() as connection:
        context.configure(
            connection=connection,
            target_metadata=target_metadata,
            compare_type=True,
        )
        with context.begin_transaction():
            context.run_migrations()


if context.is_offline_mode():
    run_migrations_offline()
else:
    run_migrations_online()
