"""Windows toast notifications."""

from __future__ import annotations

import logging

from app.config.settings import get_settings
from app.database.models.reminder import Reminder
from app.domain.enums import EventType, OffsetUnit

logger = logging.getLogger("renewora")


EVENT_LABELS = {
    EventType.RENEWAL.value: "renewal",
    EventType.EXPIRY.value: "expiry",
    EventType.RESET.value: "reset",
    EventType.PAYMENT.value: "payment",
    EventType.CUSTOM.value: "event",
}


def _format_offset(value: int, unit: str) -> str:
    unit_map = {
        OffsetUnit.MINUTES.value: "minute" if value == 1 else "minutes",
        OffsetUnit.HOURS.value: "hour" if value == 1 else "hours",
        OffsetUnit.DAYS.value: "day" if value == 1 else "days",
        OffsetUnit.WEEKS.value: "week" if value == 1 else "weeks",
    }
    label = unit_map.get(unit, unit.lower())
    return f"{value} {label}"


def build_notification(reminder: Reminder) -> tuple[str, str]:
    sub = reminder.subscription
    event_label = EVENT_LABELS.get(sub.event_type, "event")
    name = sub.name

    if reminder.offset_value == 0 or reminder.trigger_type == "AT":
        title = f"{name} {event_label} now"
        body = f"Your {name} {event_label} is happening now."
    elif reminder.offset_unit == OffsetUnit.DAYS.value and reminder.offset_value == 1:
        title = f"{name} {event_label} tomorrow"
        time_str = sub.event_time.strftime("%I:%M %p") if sub.event_time else ""
        body = f"Your {name} {event_label} is tomorrow"
        if time_str:
            body += f" at {time_str}."
        else:
            body += "."
    else:
        offset = _format_offset(reminder.offset_value, reminder.offset_unit)
        title = f"{name} {event_label} in {offset}"
        time_str = sub.event_time.strftime("%I:%M %p") if sub.event_time else ""
        body = f"Your next {event_label} is"
        if time_str:
            body += f" at {time_str}."
        else:
            body += " soon."

    if sub.price:
        currency_symbols = {"INR": "₹", "USD": "$", "EUR": "€", "GBP": "£"}
        sym = currency_symbols.get(sub.currency, sub.currency + " ")
        body += f"\n{sym}{sub.price:g}"

    return title, body


class NotificationService:
    def __init__(self) -> None:
        self.settings = get_settings()

    def show(self, title: str, body: str) -> bool:
        if not self.settings.notifications_enabled:
            return False
        try:
            from winotify import Notification, audio

            toast = Notification(
                app_id="Renewora",
                title=title,
                msg=body,
                duration="short",
            )
            if self.settings.notification_sound:
                toast.set_audio(audio.Default, loop=False)
            toast.show()
            logger.info("Notification displayed: %s", title)
            return True
        except Exception as exc:
            logger.error("Notification failed: %s", exc)
            return False

    def show_reminder(self, reminder: Reminder) -> bool:
        title, body = build_notification(reminder)
        return self.show(f"Renewora\n{title}", body)
