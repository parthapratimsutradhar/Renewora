import json
import tempfile
from datetime import date
from pathlib import Path

import pytest

from app.backup.importer import ImportMode, import_backup, load_backup_file
from app.backup.backup_schema import ReneworaBackup, CategoryBackup, SubscriptionBackup
from app.database.connection import get_session, init_db
from app.services.subscription_service import SubscriptionService
from datetime import datetime, timezone


@pytest.fixture
def db_session(monkeypatch, tmp_path):
    monkeypatch.setenv("APPDATA", str(tmp_path))
    from app.config import settings as settings_mod
    import app.database.connection as conn

    settings_mod._settings = None
    conn._engine = None
    conn._SessionLocal = None

    from app.config.settings import Settings

    settings_mod._settings = Settings(data_dir=tmp_path)
    init_db()
    session = get_session()
    yield session
    session.close()


def test_replace_import_rollback_on_bad_relationship(db_session):
    backup = ReneworaBackup(
        exported_at=datetime.now(timezone.utc),
        categories=[CategoryBackup(id=1, name="Test")],
        subscriptions=[
            SubscriptionBackup(
                id=1, category_id=99, name="Bad", event_date=date(2026, 1, 1)
            )
        ],
    )
    with pytest.raises(ValueError):
        import_backup(db_session, backup, ImportMode.REPLACE)
