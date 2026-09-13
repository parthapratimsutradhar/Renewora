from datetime import date, datetime, time
from zoneinfo import ZoneInfo

from app.domain.enums import OffsetUnit, RecurrenceType, TriggerType
from app.domain.reminder_calculator import calculate_next_reminder, calculate_reminder_time


TZ = "Asia/Kolkata"


def test_reminder_one_day_before():
    event_date = date(2026, 9, 25)
    event_time = time(10, 0)
    after = datetime(2026, 9, 20, tzinfo=ZoneInfo(TZ))
    nxt = calculate_next_reminder(
        event_date, event_time, RecurrenceType.MONTHLY, 1, TZ,
        1, OffsetUnit.DAYS, TriggerType.BEFORE, after=after,
    )
    assert nxt is not None
    assert nxt.date() == date(2026, 9, 24)
    assert nxt.hour == 10


def test_reminder_ten_minutes_before():
    event_date = date(2026, 9, 14)
    event_time = time(20, 30)
    after = datetime(2026, 9, 14, 20, 0, tzinfo=ZoneInfo(TZ))
    nxt = calculate_next_reminder(
        event_date, event_time, RecurrenceType.DAILY, 1, TZ,
        10, OffsetUnit.MINUTES, TriggerType.BEFORE, after=after,
    )
    assert nxt is not None
    assert nxt.hour == 20
    assert nxt.minute == 20


def test_at_event_time():
    event_dt = datetime(2026, 9, 25, 10, 0, tzinfo=ZoneInfo(TZ))
    reminder = calculate_reminder_time(event_dt, 0, OffsetUnit.MINUTES, TriggerType.AT)
    assert reminder == event_dt
