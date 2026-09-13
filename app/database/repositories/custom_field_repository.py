from __future__ import annotations

from sqlalchemy import select
from sqlalchemy.orm import Session

from app.database.models.custom_field import CustomField
from app.database.models.custom_field_value import CustomFieldValue


class CustomFieldRepository:
    def __init__(self, session: Session) -> None:
        self.session = session

    def get_by_category(self, category_id: int) -> list[CustomField]:
        stmt = (
            select(CustomField)
            .where(CustomField.category_id == category_id)
            .order_by(CustomField.sort_order, CustomField.name)
        )
        return list(self.session.scalars(stmt).all())

    def get_by_id(self, field_id: int) -> CustomField | None:
        return self.session.get(CustomField, field_id)

    def create(self, **kwargs) -> CustomField:
        field = CustomField(**kwargs)
        self.session.add(field)
        self.session.flush()
        return field

    def update(self, field: CustomField, **kwargs) -> CustomField:
        for key, value in kwargs.items():
            setattr(field, key, value)
        self.session.flush()
        return field

    def delete(self, field: CustomField) -> None:
        self.session.delete(field)
        self.session.flush()

    def set_value(self, subscription_id: int, field_id: int, value: str | None) -> CustomFieldValue:
        stmt = select(CustomFieldValue).where(
            CustomFieldValue.subscription_id == subscription_id,
            CustomFieldValue.field_id == field_id,
        )
        existing = self.session.scalar(stmt)
        if existing:
            existing.value = value
            self.session.flush()
            return existing
        cfv = CustomFieldValue(subscription_id=subscription_id, field_id=field_id, value=value)
        self.session.add(cfv)
        self.session.flush()
        return cfv

    def get_values_for_subscription(self, subscription_id: int) -> list[CustomFieldValue]:
        stmt = select(CustomFieldValue).where(CustomFieldValue.subscription_id == subscription_id)
        return list(self.session.scalars(stmt).all())
