"""Application bootstrap and seed data."""

from __future__ import annotations

import logging

from sqlalchemy.orm import Session

from app.database.connection import init_db, session_scope
from app.database.repositories.category_repository import CategoryRepository
from app.services.category_service import CategoryService
from app.services.custom_field_service import CustomFieldService

logger = logging.getLogger("renewora")

DEFAULT_CATEGORIES = [
    {"name": "AI Tools", "icon": "🤖", "color": "#8b5cf6"},
    {"name": "Entertainment", "icon": "🎬", "color": "#ec4899"},
    {"name": "Software", "icon": "💻", "color": "#3b82f6"},
    {"name": "Work", "icon": "💼", "color": "#f59e0b"},
    {"name": "Personal", "icon": "🏠", "color": "#10b981"},
]


def seed_default_categories(session: Session) -> None:
    repo = CategoryRepository(session)
    if repo.get_all():
        return
    logger.info("Seeding default categories")
    cat_service = CategoryService(session)
    field_service = CustomFieldService(session)
    for i, cat_data in enumerate(DEFAULT_CATEGORIES):
        cat = cat_service.create(sort_order=i, **cat_data)
        if cat.name == "AI Tools":
            field_service.create(cat.id, "Account", "EMAIL", sort_order=0)
            field_service.create(cat.id, "Platform", "TEXT", sort_order=1)
            field_service.create(cat.id, "Plan", "TEXT", sort_order=2)


def bootstrap_database() -> None:
    init_db()
    with session_scope() as session:
        seed_default_categories(session)
