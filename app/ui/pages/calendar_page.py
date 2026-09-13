from __future__ import annotations

import calendar
from datetime import datetime, timedelta
from zoneinfo import ZoneInfo

from PySide6.QtCore import Qt
from PySide6.QtWidgets import (
    QGridLayout,
    QHBoxLayout,
    QLabel,
    QPushButton,
    QVBoxLayout,
    QWidget,
)

from app.domain.enums import EventType, RecurrenceType, SubscriptionStatus
from app.domain.recurrence import get_occurrences_in_range
from app.services.subscription_service import SubscriptionService


EVENT_LABELS = {
    EventType.RENEWAL.value: "Renewal",
    EventType.EXPIRY.value: "Expiry",
    EventType.RESET.value: "Reset",
    EventType.PAYMENT.value: "Payment",
    EventType.CUSTOM.value: "Event",
}


class CalendarPage(QWidget):
    def __init__(self, subscription_service: SubscriptionService, parent=None):
        super().__init__(parent)
        self.subscription_service = subscription_service
        self.current = datetime.now()
        self.tz = ZoneInfo("Asia/Kolkata")

        layout = QVBoxLayout(self)
        layout.setContentsMargins(24, 24, 24, 24)

        nav = QHBoxLayout()
        self.prev_btn = QPushButton("◀")
        self.prev_btn.setProperty("class", "secondary")
        self.prev_btn.setFixedWidth(42)
        self.prev_btn.setCursor(Qt.CursorShape.PointingHandCursor)
        self.month_label = QLabel()
        self.month_label.setStyleSheet("font-size: 18px; font-weight: 700; color: #f8fafc;")
        self.month_label.setAlignment(Qt.AlignmentFlag.AlignCenter)
        self.next_btn = QPushButton("▶")
        self.next_btn.setProperty("class", "secondary")
        self.next_btn.setFixedWidth(42)
        self.next_btn.setCursor(Qt.CursorShape.PointingHandCursor)
        nav.addWidget(self.prev_btn)
        nav.addWidget(self.month_label, 1)
        nav.addWidget(self.next_btn)
        layout.addLayout(nav)

        self.grid = QGridLayout()
        self.grid.setSpacing(4)
        layout.addLayout(self.grid)

        self.events_label = QLabel("Select a date")
        self.events_label.setStyleSheet("color: #94a3b8; margin-top: 12px;")
        layout.addWidget(self.events_label)

        self.prev_btn.clicked.connect(self._prev_month)
        self.next_btn.clicked.connect(self._next_month)
        self._selected_date: datetime | None = None
        self.refresh()

    def _prev_month(self):
        month = self.current.month - 1
        year = self.current.year
        if month < 1:
            month = 12
            year -= 1
        self.current = self.current.replace(year=year, month=month, day=1)
        self.refresh()

    def _next_month(self):
        month = self.current.month + 1
        year = self.current.year
        if month > 12:
            month = 1
            year += 1
        self.current = self.current.replace(year=year, month=month, day=1)
        self.refresh()

    def _events_for_day(self, day: datetime) -> list[tuple[str, str]]:
        start = day.replace(hour=0, minute=0, second=0, microsecond=0, tzinfo=self.tz)
        end = start + timedelta(days=1)
        results = []
        for sub in self.subscription_service.list_all():
            if sub.status != SubscriptionStatus.ACTIVE.value:
                continue
            occurrences = get_occurrences_in_range(
                sub.event_date,
                sub.event_time,
                RecurrenceType(sub.recurrence_type),
                sub.recurrence_interval,
                sub.timezone,
                start,
                end,
            )
            for occ in occurrences:
                label = EVENT_LABELS.get(sub.event_type, "Event")
                time_str = occ.strftime("%I:%M %p")
                results.append((sub.name, f"{label} · {time_str}"))
        return results

    def refresh(self):
        while self.grid.count():
            item = self.grid.takeAt(0)
            if item.widget():
                item.widget().deleteLater()

        self.month_label.setText(self.current.strftime("%B %Y"))
        for i, day_name in enumerate(["Sun", "Mon", "Tue", "Wed", "Thu", "Fri", "Sat"]):
            lbl = QLabel(day_name)
            lbl.setAlignment(Qt.AlignmentFlag.AlignCenter)
            lbl.setStyleSheet("color: #64748b; font-weight: 600;")
            self.grid.addWidget(lbl, 0, i)

        cal = calendar.Calendar(firstweekday=6)
        month_days = cal.monthdatescalendar(self.current.year, self.current.month)
        today = datetime.now(self.tz).date()

        for row_idx, week in enumerate(month_days, start=1):
            for col_idx, day in enumerate(week):
                btn = QPushButton(str(day.day))
                btn.setFixedHeight(48)
                btn.setCursor(Qt.CursorShape.PointingHandCursor)
                in_month = day.month == self.current.month
                style = (
                    "background: rgba(30, 41, 59, 0.9); border: 1px solid rgba(148, 163, 184, 0.18); "
                    "border-radius: 10px; color: #e2e8f0;"
                )
                if day == today:
                    style = (
                        "background: qlineargradient(x1:0, y1:0, x2:1, y2:0, stop:0 #6366f1, stop:1 #4f46e5); "
                        "border: 1px solid rgba(165, 180, 252, 0.5); border-radius: 10px; color: #f8fafc;"
                    )
                if not in_month:
                    style += " color: #475569;"
                events = self._events_for_day(datetime.combine(day, datetime.min.time()))
                if events and in_month:
                    style += " font-weight: 700;"
                btn.setStyleSheet(style)
                btn.clicked.connect(lambda checked=False, d=day: self._select_day(d))
                self.grid.addWidget(btn, row_idx, col_idx)

    def _select_day(self, day):
        dt = datetime.combine(day, datetime.min.time())
        events = self._events_for_day(dt)
        if not events:
            self.events_label.setText(f"{day.strftime('%d %b %Y')}: No events")
            return
        lines = [f"{day.strftime('%d %b %Y')}:"] + [f"  {name} — {detail}" for name, detail in events]
        self.events_label.setText("\n".join(lines))
