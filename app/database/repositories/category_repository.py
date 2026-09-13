from __future__ import annotations

from sqlalchemy import select
from sqlalchemy.orm import Session, selectinload

from app.database.models.category import Category


class CategoryRepository:
    def __init__(self, session: Session) -> None:
        self.session = session

    def get_all(self) -> list[Category]:
        stmt = (
            select(Category)
            .options(selectinload(Category.custom_fields))
            .order_by(Category.sort_order, Category.name)
        )
        return list(self.session.scalars(stmt).all())

    def get_by_id(self, category_id: int) -> Category | None:
        return self.session.get(Category, category_id)

    def get_by_name(self, name: str) -> Category | None:
        stmt = select(Category).where(Category.name == name)
        return self.session.scalar(stmt)

    def create(self, **kwargs) -> Category:
        cat = Category(**kwargs)
        self.session.add(cat)
        self.session.flush()
        return cat

    def update(self, category: Category, **kwargs) -> Category:
        for key, value in kwargs.items():
            setattr(category, key, value)
        self.session.flush()
        return category

    def delete(self, category: Category) -> None:
        self.session.delete(category)
        self.session.flush()

    def count_subscriptions(self, category_id: int) -> int:
        cat = self.get_by_id(category_id)
        return len(cat.subscriptions) if cat else 0
