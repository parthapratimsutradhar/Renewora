from __future__ import annotations

from datetime import datetime, timezone

from sqlalchemy.orm import Session

from app.database.models.reminder import Reminder
from app.database.repositories.reminder_repository import ReminderRepository
from app.database.repositories.subscription_repository import SubscriptionRepository
from app.domain.enums import OffsetUnit, RecurrenceType, TriggerType
from app.domain.reminder_calculator import calculate_next_reminder


class ReminderService:
    def __init__(self, session: Session) -> None:
        self.repo = ReminderRepository(session)
        self.sub_repo = SubscriptionRepository(session)
        self.session = session

    def list_enabled(self) -> list[Reminder]:
        return self.repo.get_all_enabled()

    def list_for_subscription(self, subscription_id: int) -> list[Reminder]:
        return self.repo.get_by_subscription(subscription_id)

    def create(self, subscription_id: int, **kwargs) -> Reminder:
        sub = self.sub_repo.get_by_id(subscription_id)
        if not sub:
            raise ValueError("Subscription not found.")
        next_at = calculate_next_reminder(
            sub.event_date,
            sub.event_time,
            RecurrenceType(sub.recurrence_type),
            sub.recurrence_interval,
            sub.timezone,
            kwargs.get("offset_value", 1),
            OffsetUnit(kwargs.get("offset_unit", "DAYS")),
            TriggerType(kwargs.get("trigger_type", "BEFORE")),
        )
        reminder = self.repo.create(
            subscription_id=subscription_id,
            next_trigger_at=next_at,
            **kwargs,
        )
        self.session.commit()
        return reminder

    def update(self, reminder_id: int, **kwargs) -> Reminder:
        reminder = self.repo.get_by_id(reminder_id)
        if not reminder:
            raise ValueError("Reminder not found.")
        reminder = self.repo.update(reminder, **kwargs)
        self._recalculate_next(reminder)
        self.session.commit()
        return reminder

    def delete(self, reminder_id: int) -> None:
        reminder = self.repo.get_by_id(reminder_id)
        if not reminder:
            raise ValueError("Reminder not found.")
        self.repo.delete(reminder)
        self.session.commit()

    def _recalculate_next(self, reminder: Reminder) -> None:
        sub = reminder.subscription or self.sub_repo.get_by_id(reminder.subscription_id)
        if not sub or not reminder.enabled:
            reminder.next_trigger_at = None
            return
        next_at = calculate_next_reminder(
            sub.event_date,
            sub.event_time,
            RecurrenceType(sub.recurrence_type),
            sub.recurrence_interval,
            sub.timezone,
            reminder.offset_value,
            OffsetUnit(reminder.offset_unit),
            TriggerType(reminder.trigger_type),
        )
        reminder.next_trigger_at = next_at

    def recalculate_all(self) -> None:
        for reminder in self.repo.get_all_enabled():
            self._recalculate_next(reminder)
        self.session.commit()

    def mark_triggered(self, reminder_id: int) -> None:
        now = datetime.now(timezone.utc)
        reminder = self.repo.get_by_id(reminder_id)
        if not reminder:
            return
        self.repo.mark_triggered(reminder_id, now)
        self._recalculate_next(reminder)
        self.session.commit()
