import json
import tempfile
from datetime import date
from pathlib import Path

import pytest

from app.backup.exporter import export_to_file
from app.backup.importer import ImportMode, import_backup, load_backup_file
from app.database.connection import get_engine, get_session, init_db
from app.services.category_service import CategoryService
from app.services.subscription_service import SubscriptionService


@pytest.fixture
def db_session(monkeypatch, tmp_path):
    db_path = tmp_path / "test.db"
    monkeypatch.setenv("APPDATA", str(tmp_path))
    from app.config import settings as settings_mod

    settings_mod._settings = None
    import app.database.connection as conn

    conn._engine = None
    conn._SessionLocal = None

    from app.config.settings import Settings

    settings_mod._settings = Settings(data_dir=tmp_path)
    init_db()
    session = get_session()
    yield session
    session.close()


def test_export_import_roundtrip(db_session):
    cat_svc = CategoryService(db_session)
    sub_svc = SubscriptionService(db_session)

    cat = cat_svc.create("Test Cat", icon="🧪")
    sub_svc.create(
        category_id=cat.id,
        name="Netflix",
        event_date=date(2026, 9, 25),
        reminders=[{"offset_value": 1, "offset_unit": "DAYS"}],
    )

    with tempfile.TemporaryDirectory() as td:
        path = Path(td) / "backup.json"
        export_to_file(db_session, path)
        data = json.loads(path.read_text())
        assert data["format"] == "renewora"
        assert data["version"] == 1
        assert len(data["subscriptions"]) == 1

        backup = load_backup_file(path)
        assert len(backup.categories) == 1


def test_invalid_backup_rejected():
    with tempfile.NamedTemporaryFile(mode="w", suffix=".json", delete=False) as f:
        json.dump({"format": "wrong"}, f)
        path = Path(f.name)
    with pytest.raises(ValueError):
        load_backup_file(path)
