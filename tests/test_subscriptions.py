from datetime import date

import pytest

from app.database.connection import get_engine, get_session, init_db
from app.services.category_service import CategoryService
from app.services.subscription_service import SubscriptionService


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


def test_create_subscription(db_session):
    cat_svc = CategoryService(db_session)
    sub_svc = SubscriptionService(db_session)
    cat = cat_svc.create("Software")
    sub = sub_svc.create(
        category_id=cat.id,
        name="Adobe",
        event_date=date(2026, 9, 18),
        price=999.0,
    )
    assert sub.name == "Adobe"
    assert sub.id is not None
    subs = sub_svc.list_all()
    assert len(subs) == 1


def test_dashboard_stats(db_session):
    cat_svc = CategoryService(db_session)
    sub_svc = SubscriptionService(db_session)
    cat = cat_svc.create("AI")
    sub_svc.create(category_id=cat.id, name="Claude", event_date=date(2026, 9, 14))
    stats = sub_svc.get_dashboard_stats()
    assert stats["active"] == 1
