"""Database engine and session management."""

from __future__ import annotations

from collections.abc import Generator
from contextlib import contextmanager
from pathlib import Path

from alembic import command
from alembic.config import Config
from sqlalchemy import create_engine, event, inspect
from sqlalchemy.engine import Engine
from sqlalchemy.orm import Session, sessionmaker

from app.config.settings import get_settings

_engine: Engine | None = None
_SessionLocal: sessionmaker[Session] | None = None


def get_engine() -> Engine:
    global _engine
    if _engine is None:
        settings = get_settings()
        settings.ensure_dirs()
        _engine = create_engine(
            f"sqlite:///{settings.db_path}",
            connect_args={"check_same_thread": False},
            echo=False,
        )

        @event.listens_for(_engine, "connect")
        def _set_sqlite_pragma(dbapi_conn, _connection_record):  # noqa: ANN001
            cursor = dbapi_conn.cursor()
            cursor.execute("PRAGMA foreign_keys=ON")
            cursor.close()

    return _engine


def get_session_factory() -> sessionmaker[Session]:
    global _SessionLocal
    if _SessionLocal is None:
        _SessionLocal = sessionmaker(bind=get_engine(), autoflush=False, autocommit=False)
    return _SessionLocal


def get_session() -> Session:
    return get_session_factory()()


@contextmanager
def session_scope() -> Generator[Session, None, None]:
    session = get_session()
    try:
        yield session
        session.commit()
    except Exception:
        session.rollback()
        raise
    finally:
        session.close()


def init_db() -> None:
    settings = get_settings()
    engine = get_engine()
    inspector = inspect(engine)
    tables = set(inspector.get_table_names())
    migration_config = Config(str(Path(__file__).resolve().parents[2] / "alembic.ini"))
    migration_config.set_main_option(
        "sqlalchemy.url", f"sqlite:///{settings.db_path}"
    )

    if tables and "alembic_version" not in tables:
        expected_tables = {
            "categories",
            "custom_fields",
            "custom_field_values",
            "subscriptions",
            "reminders",
        }
        if expected_tables.issubset(tables):
            # Databases created by the pre-Alembic bootstrap already match 001.
            command.stamp(migration_config, "001")
            return

    command.upgrade(migration_config, "head")
