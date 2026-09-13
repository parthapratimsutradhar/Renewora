from __future__ import annotations

from datetime import datetime, timedelta
from zoneinfo import ZoneInfo

from sqlalchemy.orm import Session

from app.database.models.subscription import Subscription
from app.database.repositories.subscription_repository import SubscriptionRepository
from app.domain.enums import RecurrenceType, SubscriptionStatus
from app.domain.recurrence import get_next_occurrence


class SearchService:
    def __init__(self, session: Session) -> None:
        self.repo = SubscriptionRepository(session)

    def search(self, query: str) -> list[Subscription]:
        if not query.strip():
            return self.repo.get_all()
        return self.repo.search_text(query.strip())

    def filter_subscriptions(
        self,
        subs: list[Subscription],
        filter_name: str,
        tz_name: str = "Asia/Kolkata",
    ) -> list[Subscription]:
        tz = ZoneInfo(tz_name)
        now = datetime.now(tz)
        today_start = now.replace(hour=0, minute=0, second=0, microsecond=0)
        today_end = today_start + timedelta(days=1)
        tomorrow_end = today_start + timedelta(days=2)
        week_end = today_start + timedelta(days=7)
        month_end = today_start + timedelta(days=31)

        if filter_name == "All":
            return subs
        if filter_name == "Active":
            return [s for s in subs if s.status == SubscriptionStatus.ACTIVE.value]
        if filter_name == "Expired":
            return [s for s in subs if s.status == SubscriptionStatus.EXPIRED.value]
        if filter_name == "Cancelled":
            return [s for s in subs if s.status == SubscriptionStatus.CANCELLED.value]

        filtered: list[Subscription] = []
        for sub in subs:
            if sub.status != SubscriptionStatus.ACTIVE.value:
                continue
            nxt = get_next_occurrence(
                sub.event_date,
                sub.event_time,
                RecurrenceType(sub.recurrence_type),
                sub.recurrence_interval,
                sub.timezone,
                after=now,
            )
            if nxt is None:
                if filter_name == "Overdue":
                    filtered.append(sub)
                continue

            if filter_name == "Today" and today_start <= nxt < today_end:
                filtered.append(sub)
            elif filter_name == "Tomorrow" and today_end <= nxt < tomorrow_end:
                filtered.append(sub)
            elif filter_name == "This Week" and today_start <= nxt < week_end:
                filtered.append(sub)
            elif filter_name == "This Month" and today_start <= nxt < month_end:
                filtered.append(sub)
            elif filter_name == "Upcoming" and nxt >= now:
                filtered.append(sub)
            elif filter_name == "Overdue" and nxt < now and sub.recurrence_type == RecurrenceType.ONCE.value:
                filtered.append(sub)

        return filtered

    def sort_subscriptions(
        self,
        subs: list[Subscription],
        sort_name: str,
        tz_name: str = "Asia/Kolkata",
    ) -> list[Subscription]:
        tz = ZoneInfo(tz_name)
        now = datetime.now(tz)

        if sort_name == "Name":
            return sorted(subs, key=lambda s: s.name.lower())
        if sort_name == "Price":
            return sorted(subs, key=lambda s: (s.price is None, s.price or 0))

        def nearest_key(sub: Subscription) -> datetime:
            nxt = get_next_occurrence(
                sub.event_date,
                sub.event_time,
                RecurrenceType(sub.recurrence_type),
                sub.recurrence_interval,
                sub.timezone,
                after=now,
            )
            return nxt or datetime.max.replace(tzinfo=tz)

        return sorted(subs, key=nearest_key)
