from __future__ import annotations

from sqlalchemy import or_, select
from sqlalchemy.orm import Session, selectinload

from app.database.models.custom_field_value import CustomFieldValue
from app.database.models.subscription import Subscription


class SubscriptionRepository:
    def __init__(self, session: Session) -> None:
        self.session = session

    def _base_query(self):
        return select(Subscription).options(
            selectinload(Subscription.category),
            selectinload(Subscription.custom_field_values).selectinload(CustomFieldValue.field),
            selectinload(Subscription.reminders),
        )

    def get_all(self) -> list[Subscription]:
        return list(self.session.scalars(self._base_query().order_by(Subscription.name)).all())

    def get_by_id(self, sub_id: int) -> Subscription | None:
        stmt = self._base_query().where(Subscription.id == sub_id)
        return self.session.scalar(stmt)

    def get_by_status(self, status: str) -> list[Subscription]:
        stmt = self._base_query().where(Subscription.status == status)
        return list(self.session.scalars(stmt).all())

    def search_text(self, query: str) -> list[Subscription]:
        from app.database.models.custom_field_value import CustomFieldValue

        pattern = f"%{query}%"
        stmt = (
            self._base_query()
            .join(Subscription.category, isouter=True)
            .outerjoin(CustomFieldValue)
            .where(
                or_(
                    Subscription.name.ilike(pattern),
                    Subscription.description.ilike(pattern),
                    Subscription.website.ilike(pattern),
                    CustomFieldValue.value.ilike(pattern),
                )
            )
            .distinct()
        )
        return list(self.session.scalars(stmt).all())

    def create(self, **kwargs) -> Subscription:
        sub = Subscription(**kwargs)
        self.session.add(sub)
        self.session.flush()
        return sub

    def update(self, sub: Subscription, **kwargs) -> Subscription:
        for key, value in kwargs.items():
            setattr(sub, key, value)
        self.session.flush()
        return sub

    def delete(self, sub: Subscription) -> None:
        self.session.delete(sub)
        self.session.flush()
