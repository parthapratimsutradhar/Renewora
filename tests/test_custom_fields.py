from datetime import date

import pytest

from app.database.connection import get_session, init_db
from app.services.category_service import CategoryService
from app.services.custom_field_service import CustomFieldService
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


def test_custom_field_on_subscription(db_session):
    cat_svc = CategoryService(db_session)
    field_svc = CustomFieldService(db_session)
    sub_svc = SubscriptionService(db_session)

    cat = cat_svc.create("AI Tools")
    field = field_svc.create(cat.id, "Account", "EMAIL")
    sub = sub_svc.create(
        category_id=cat.id,
        name="Claude",
        event_date=date(2026, 9, 14),
        custom_fields={field.id: "user@gmail.com"},
    )
    assert sub.custom_field_values
    assert sub.custom_field_values[0].value == "user@gmail.com"
