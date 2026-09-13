from __future__ import annotations

from sqlalchemy.orm import Session

from app.database.models.custom_field import CustomField
from app.database.repositories.custom_field_repository import CustomFieldRepository


class CustomFieldService:
    def __init__(self, session: Session) -> None:
        self.repo = CustomFieldRepository(session)
        self.session = session

    def list_by_category(self, category_id: int) -> list[CustomField]:
        return self.repo.get_by_category(category_id)

    def get(self, field_id: int) -> CustomField | None:
        return self.repo.get_by_id(field_id)

    def create(
        self,
        category_id: int,
        name: str,
        field_type: str = "TEXT",
        required: bool = False,
        sort_order: int = 0,
    ) -> CustomField:
        field = self.repo.create(
            category_id=category_id,
            name=name,
            field_type=field_type,
            required=required,
            sort_order=sort_order,
        )
        self.session.commit()
        return field

    def update(self, field_id: int, **kwargs) -> CustomField:
        field = self.repo.get_by_id(field_id)
        if not field:
            raise ValueError("Custom field not found.")
        field = self.repo.update(field, **kwargs)
        self.session.commit()
        return field

    def delete(self, field_id: int) -> None:
        field = self.repo.get_by_id(field_id)
        if not field:
            raise ValueError("Custom field not found.")
        self.repo.delete(field)
        self.session.commit()
