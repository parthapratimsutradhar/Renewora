from datetime import date, datetime, time
from zoneinfo import ZoneInfo

import pytest

from app.domain.enums import RecurrenceType
from app.domain.recurrence import get_next_occurrence, get_occurrences_in_range


TZ = "Asia/Kolkata"


def test_january_31_to_february():
    event_date = date(2026, 1, 31)
    event_time = time(10, 0)
    after = datetime(2026, 1, 31, 10, 0, tzinfo=ZoneInfo(TZ))
    nxt = get_next_occurrence(
        event_date, event_time, RecurrenceType.MONTHLY, 1, TZ, after=after + __import__("datetime").timedelta(seconds=1)
    )
    assert nxt is not None
    assert nxt.date() == date(2026, 2, 28)


def test_february_29_leap_year():
    event_date = date(2024, 2, 29)
    event_time = time(9, 0)
    after = datetime(2024, 2, 29, 9, 0, tzinfo=ZoneInfo(TZ))
    nxt = get_next_occurrence(
        event_date, event_time, RecurrenceType.YEARLY, 1, TZ,
        after=after + __import__("datetime").timedelta(seconds=1),
    )
    assert nxt is not None
    assert nxt.date() == date(2025, 2, 28)


def test_december_31_yearly():
    event_date = date(2025, 12, 31)
    after = datetime(2025, 12, 31, 12, 0, tzinfo=ZoneInfo(TZ))
    nxt = get_next_occurrence(
        event_date, None, RecurrenceType.YEARLY, 1, TZ,
        after=after + __import__("datetime").timedelta(seconds=1),
    )
    assert nxt is not None
    assert nxt.date() == date(2026, 12, 31)


def test_daily_recurrence():
    event_date = date(2026, 9, 14)
    event_time = time(20, 30)
    after = datetime(2026, 9, 14, 20, 30, tzinfo=ZoneInfo(TZ))
    nxt = get_next_occurrence(
        event_date, event_time, RecurrenceType.DAILY, 1, TZ,
        after=after + __import__("datetime").timedelta(seconds=1),
    )
    assert nxt is not None
    assert nxt.date() == date(2026, 9, 15)


def test_once_past_returns_none():
    event_date = date(2020, 1, 1)
    after = datetime(2026, 1, 1, tzinfo=ZoneInfo(TZ))
    nxt = get_next_occurrence(event_date, None, RecurrenceType.ONCE, 1, TZ, after=after)
    assert nxt is None


def test_occurrences_in_range_weekly():
    event_date = date(2026, 9, 1)
    start = datetime(2026, 9, 1, tzinfo=ZoneInfo(TZ))
    end = datetime(2026, 9, 30, 23, 59, tzinfo=ZoneInfo(TZ))
    occ = get_occurrences_in_range(
        event_date, time(10, 0), RecurrenceType.WEEKLY, 1, TZ, start, end
    )
    assert len(occ) >= 4
