from __future__ import annotations

from datetime import date, datetime, time, timedelta
from zoneinfo import ZoneInfo

from sqlalchemy.orm import Session

from app.database.models.subscription import Subscription
from app.database.repositories.custom_field_repository import CustomFieldRepository
from app.database.repositories.reminder_repository import ReminderRepository
from app.database.repositories.subscription_repository import SubscriptionRepository
from app.domain.enums import EventType, OffsetUnit, RecurrenceType, SubscriptionStatus, TriggerType
from app.domain.recurrence import get_next_occurrence
from app.domain.reminder_calculator import calculate_next_reminder


class SubscriptionService:
    def __init__(self, session: Session) -> None:
        self.repo = SubscriptionRepository(session)
        self.field_repo = CustomFieldRepository(session)
        self.reminder_repo = ReminderRepository(session)
        self.session = session

    def list_all(self) -> list[Subscription]:
        return self.repo.get_all()

    def get(self, sub_id: int) -> Subscription | None:
        return self.repo.get_by_id(sub_id)

    def create(
        self,
        category_id: int,
        name: str,
        event_date: date,
        event_type: str = EventType.RENEWAL.value,
        event_time: time | None = None,
        timezone: str = "Asia/Kolkata",
        recurrence_type: str = RecurrenceType.MONTHLY.value,
        recurrence_interval: int = 1,
        status: str = SubscriptionStatus.ACTIVE.value,
        description: str | None = None,
        price: float | None = None,
        currency: str = "INR",
        website: str | None = None,
        custom_fields: dict[int, str] | None = None,
        reminders: list[dict] | None = None,
    ) -> Subscription:
        sub = self.repo.create(
            category_id=category_id,
            name=name,
            description=description,
            event_type=event_type,
            status=status,
            event_date=event_date,
            event_time=event_time,
            timezone=timezone,
            recurrence_type=recurrence_type,
            recurrence_interval=recurrence_interval,
            price=price,
            currency=currency,
            website=website,
        )
        if custom_fields:
            for field_id, value in custom_fields.items():
                self.field_repo.set_value(sub.id, field_id, value)
        if reminders:
            for r in reminders:
                self._create_reminder(sub, r)
        self.session.commit()
        return self.repo.get_by_id(sub.id)  # type: ignore[return-value]

    def update(self, sub_id: int, **kwargs) -> Subscription:
        sub = self.repo.get_by_id(sub_id)
        if not sub:
            raise ValueError("Subscription not found.")
        custom_fields = kwargs.pop("custom_fields", None)
        sub = self.repo.update(sub, **kwargs)
        if custom_fields:
            for field_id, value in custom_fields.items():
                self.field_repo.set_value(sub.id, field_id, value)
        self.session.commit()
        return self.repo.get_by_id(sub.id)  # type: ignore[return-value]

    def delete(self, sub_id: int) -> None:
        sub = self.repo.get_by_id(sub_id)
        if not sub:
            raise ValueError("Subscription not found.")
        self.repo.delete(sub)
        self.session.commit()

    def _create_reminder(self, sub: Subscription, data: dict) -> None:
        next_at = calculate_next_reminder(
            sub.event_date,
            sub.event_time,
            RecurrenceType(sub.recurrence_type),
            sub.recurrence_interval,
            sub.timezone,
            data.get("offset_value", 1),
            OffsetUnit(data.get("offset_unit", "DAYS")),
            TriggerType(data.get("trigger_type", "BEFORE")),
        )
        self.reminder_repo.create(
            subscription_id=sub.id,
            offset_value=data.get("offset_value", 1),
            offset_unit=data.get("offset_unit", "DAYS"),
            trigger_type=data.get("trigger_type", "BEFORE"),
            enabled=data.get("enabled", True),
            next_trigger_at=next_at,
        )

    def get_next_event(self, sub: Subscription, after: datetime | None = None) -> datetime | None:
        return get_next_occurrence(
            sub.event_date,
            sub.event_time,
            RecurrenceType(sub.recurrence_type),
            sub.recurrence_interval,
            sub.timezone,
            after=after,
        )

    def get_dashboard_stats(self) -> dict[str, int]:
        subs = self.list_all()
        active = [s for s in subs if s.status == SubscriptionStatus.ACTIVE.value]
        now = datetime.now()
        tz = ZoneInfo("Asia/Kolkata")
        today_start = datetime.now(tz).replace(hour=0, minute=0, second=0, microsecond=0)
        today_end = today_start + timedelta(days=1)
        week_end = today_start + timedelta(days=7)

        today_count = 0
        week_count = 0
        overdue = 0

        for sub in active:
            nxt = self.get_next_event(sub, after=datetime.now(tz))
            if nxt is None:
                continue
            if nxt < now.replace(tzinfo=tz) and sub.recurrence_type == RecurrenceType.ONCE.value:
                overdue += 1
            elif today_start <= nxt < today_end:
                today_count += 1
            elif today_start <= nxt < week_end:
                week_count += 1

        return {
            "active": len(active),
            "this_week": week_count + today_count,
            "today": today_count,
            "overdue": overdue,
        }

    def get_upcoming(self, limit: int = 10) -> list[tuple[Subscription, datetime]]:
        tz = ZoneInfo("Asia/Kolkata")
        now = datetime.now(tz)
        results: list[tuple[Subscription, datetime]] = []
        for sub in self.list_all():
            if sub.status != SubscriptionStatus.ACTIVE.value:
                continue
            nxt = self.get_next_event(sub, after=now)
            if nxt:
                results.append((sub, nxt))
        results.sort(key=lambda x: x[1])
        return results[:limit]
