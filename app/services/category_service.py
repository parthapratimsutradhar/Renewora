from __future__ import annotations

from sqlalchemy.orm import Session

from app.database.models.category import Category
from app.database.repositories.category_repository import CategoryRepository


class CategoryService:
    def __init__(self, session: Session) -> None:
        self.repo = CategoryRepository(session)
        self.session = session

    def list_all(self) -> list[Category]:
        return self.repo.get_all()

    def get(self, category_id: int) -> Category | None:
        return self.repo.get_by_id(category_id)

    def create(self, name: str, icon: str = "📁", color: str = "#6366f1", sort_order: int = 0) -> Category:
        if self.repo.get_by_name(name):
            raise ValueError(f"Category '{name}' already exists.")
        cat = self.repo.create(name=name, icon=icon, color=color, sort_order=sort_order)
        self.session.commit()
        return cat

    def update(self, category_id: int, **kwargs) -> Category:
        cat = self.repo.get_by_id(category_id)
        if not cat:
            raise ValueError("Category not found.")
        if "name" in kwargs and kwargs["name"] != cat.name:
            existing = self.repo.get_by_name(kwargs["name"])
            if existing:
                raise ValueError(f"Category '{kwargs['name']}' already exists.")
        cat = self.repo.update(cat, **kwargs)
        self.session.commit()
        return cat

    def delete(self, category_id: int) -> None:
        cat = self.repo.get_by_id(category_id)
        if not cat:
            raise ValueError("Category not found.")
        self.repo.delete(cat)
        self.session.commit()

    def subscription_count(self, category_id: int) -> int:
        return self.repo.count_subscriptions(category_id)
