"""Recurrence calculation engine."""

from __future__ import annotations

import calendar
from datetime import date, datetime, timedelta
from zoneinfo import ZoneInfo

from app.domain.enums import RecurrenceType


def _add_months(d: date, months: int) -> date:
    """Add months preserving day-of-month when possible."""
    month = d.month - 1 + months
    year = d.year + month // 12
    month = month % 12 + 1
    last_day = calendar.monthrange(year, month)[1]
    day = min(d.day, last_day)
    return date(year, month, day)


def get_next_occurrence(
    event_date: date,
    event_time: datetime.time | None,
    recurrence_type: RecurrenceType,
    recurrence_interval: int,
    timezone: str,
    after: datetime | None = None,
) -> datetime | None:
    """Return the next occurrence at or after `after` (defaults to now in timezone)."""
    tz = ZoneInfo(timezone)
    if after is None:
        after = datetime.now(tz)
    elif after.tzinfo is None:
        after = after.replace(tzinfo=tz)
    else:
        after = after.astimezone(tz)

    t = event_time or datetime.min.time()
    current = datetime.combine(event_date, t, tzinfo=tz)

    if recurrence_type == RecurrenceType.ONCE:
        return current if current >= after else None

    interval = max(recurrence_interval, 1)

    if recurrence_type == RecurrenceType.DAILY:
        while current < after:
            current += timedelta(days=interval)
        return current

    if recurrence_type == RecurrenceType.WEEKLY:
        while current < after:
            current += timedelta(weeks=interval)
        return current

    if recurrence_type == RecurrenceType.MONTHLY:
        while current < after:
            next_date = _add_months(current.date(), interval)
            current = datetime.combine(next_date, t, tzinfo=tz)
        return current

    if recurrence_type == RecurrenceType.YEARLY:
        while current < after:
            try:
                next_date = current.date().replace(year=current.date().year + interval)
            except ValueError:
                next_date = current.date().replace(year=current.date().year + interval, day=28)
            current = datetime.combine(next_date, t, tzinfo=tz)
        return current

    if recurrence_type == RecurrenceType.CUSTOM_DAYS:
        while current < after:
            current += timedelta(days=interval)
        return current

    if recurrence_type == RecurrenceType.CUSTOM_WEEKS:
        while current < after:
            current += timedelta(weeks=interval)
        return current

    if recurrence_type == RecurrenceType.CUSTOM_MONTHS:
        while current < after:
            next_date = _add_months(current.date(), interval)
            current = datetime.combine(next_date, t, tzinfo=tz)
        return current

    return None


def get_occurrences_in_range(
    event_date: date,
    event_time: datetime.time | None,
    recurrence_type: RecurrenceType,
    recurrence_interval: int,
    timezone: str,
    range_start: datetime,
    range_end: datetime,
) -> list[datetime]:
    """Return all occurrences within [range_start, range_end]."""
    tz = ZoneInfo(timezone)
    if range_start.tzinfo is None:
        range_start = range_start.replace(tzinfo=tz)
    if range_end.tzinfo is None:
        range_end = range_end.replace(tzinfo=tz)

    results: list[datetime] = []
    cursor = range_start

    while True:
        nxt = get_next_occurrence(
            event_date, event_time, recurrence_type, recurrence_interval, timezone, after=cursor
        )
        if nxt is None or nxt > range_end:
            break
        results.append(nxt)
        cursor = nxt + timedelta(seconds=1)

    return results
