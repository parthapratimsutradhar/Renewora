from __future__ import annotations

from datetime import datetime

from sqlalchemy import select
from sqlalchemy.orm import Session, selectinload

from app.database.models.reminder import Reminder
from app.database.models.subscription import Subscription


class ReminderRepository:
    def __init__(self, session: Session) -> None:
        self.session = session

    def get_all_enabled(self) -> list[Reminder]:
        stmt = (
            select(Reminder)
            .where(Reminder.enabled.is_(True))
            .options(
                selectinload(Reminder.subscription).selectinload(Subscription.category)
            )
        )
        return list(self.session.scalars(stmt).all())

    def get_by_id(self, reminder_id: int) -> Reminder | None:
        return self.session.get(Reminder, reminder_id)

    def get_by_subscription(self, subscription_id: int) -> list[Reminder]:
        stmt = select(Reminder).where(Reminder.subscription_id == subscription_id)
        return list(self.session.scalars(stmt).all())

    def create(self, **kwargs) -> Reminder:
        reminder = Reminder(**kwargs)
        self.session.add(reminder)
        self.session.flush()
        return reminder

    def update(self, reminder: Reminder, **kwargs) -> Reminder:
        for key, value in kwargs.items():
            setattr(reminder, key, value)
        self.session.flush()
        return reminder

    def delete(self, reminder: Reminder) -> None:
        self.session.delete(reminder)
        self.session.flush()

    def update_next_trigger(self, reminder_id: int, next_trigger_at: datetime | None) -> None:
        reminder = self.get_by_id(reminder_id)
        if reminder:
            reminder.next_trigger_at = next_trigger_at
            self.session.flush()

    def mark_triggered(self, reminder_id: int, triggered_at: datetime) -> None:
        reminder = self.get_by_id(reminder_id)
        if reminder:
            reminder.last_triggered_at = triggered_at
            self.session.flush()
