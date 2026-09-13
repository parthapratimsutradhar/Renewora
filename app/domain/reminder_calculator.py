"""Reminder time calculations."""

from __future__ import annotations

from datetime import date, datetime, timedelta
from zoneinfo import ZoneInfo

from app.domain.enums import OffsetUnit, RecurrenceType, TriggerType
from app.domain.recurrence import get_next_occurrence


def _offset_to_timedelta(value: int, unit: OffsetUnit) -> timedelta:
    if unit == OffsetUnit.MINUTES:
        return timedelta(minutes=value)
    if unit == OffsetUnit.HOURS:
        return timedelta(hours=value)
    if unit == OffsetUnit.DAYS:
        return timedelta(days=value)
    if unit == OffsetUnit.WEEKS:
        return timedelta(weeks=value)
    return timedelta()


def calculate_reminder_time(
    event_datetime: datetime,
    offset_value: int,
    offset_unit: OffsetUnit,
    trigger_type: TriggerType,
) -> datetime:
    """Calculate when a reminder should fire for a given event occurrence."""
    if trigger_type == TriggerType.AT:
        return event_datetime
    return event_datetime - _offset_to_timedelta(offset_value, offset_unit)


def calculate_next_reminder(
    event_date: date,
    event_time: datetime.time | None,
    recurrence_type: RecurrenceType,
    recurrence_interval: int,
    timezone: str,
    offset_value: int,
    offset_unit: OffsetUnit,
    trigger_type: TriggerType,
    after: datetime | None = None,
) -> datetime | None:
    """Find the next reminder trigger time at or after `after`."""
    tz = ZoneInfo(timezone)
    if after is None:
        after = datetime.now(tz)
    elif after.tzinfo is None:
        after = after.replace(tzinfo=tz)
    else:
        after = after.astimezone(tz)

    event_dt = get_next_occurrence(
        event_date, event_time, recurrence_type, recurrence_interval, timezone, after=after
    )
    if event_dt is None:
        return None

    reminder_time = calculate_reminder_time(event_dt, offset_value, offset_unit, trigger_type)

    if reminder_time >= after:
        return reminder_time

    # Reminder for this occurrence is in the past; advance to next occurrence
    next_event = get_next_occurrence(
        event_date,
        event_time,
        recurrence_type,
        recurrence_interval,
        timezone,
        after=event_dt + timedelta(seconds=1),
    )
    if next_event is None:
        return None
    return calculate_reminder_time(next_event, offset_value, offset_unit, trigger_type)
