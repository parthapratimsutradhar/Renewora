from __future__ import annotations

from datetime import datetime

from PySide6.QtCore import Qt, Signal
from PySide6.QtWidgets import QFrame, QHBoxLayout, QLabel, QPushButton, QVBoxLayout

from app.database.models.subscription import Subscription
from app.domain.enums import EventType


EVENT_LABELS = {
    EventType.RENEWAL.value: "Renewal",
    EventType.EXPIRY.value: "Expiry",
    EventType.RESET.value: "Reset",
    EventType.PAYMENT.value: "Payment",
    EventType.CUSTOM.value: "Event",
}


class SubscriptionCard(QFrame):
    clicked = Signal(int)
    edit_requested = Signal(int)

    def __init__(self, subscription: Subscription, next_event: datetime | None = None, parent=None):
        super().__init__(parent)
        self.subscription = subscription
        self.setProperty("class", "card")
        self.setFrameShape(QFrame.Shape.StyledPanel)
        self.setCursor(Qt.CursorShape.PointingHandCursor)
        self.setStyleSheet(
            "QFrame { background: qlineargradient(x1:0, y1:0, x2:1, y2:1, "
            "stop:0 rgba(30, 41, 59, 0.96), stop:1 rgba(15, 23, 42, 0.9)); "
            "border: 1px solid rgba(148, 163, 184, 0.18); border-radius: 16px; padding: 2px; }"
            "QFrame:hover { border-color: rgba(129, 140, 248, 0.8); }"
        )

        layout = QHBoxLayout(self)
        layout.setContentsMargins(18, 14, 14, 14)
        layout.setSpacing(14)
        info = QVBoxLayout()
        info.setSpacing(6)

        name = QLabel(subscription.name)
        name.setStyleSheet("font-size: 15px; font-weight: 700; color: #f8fafc;")

        cat_name = subscription.category.name if subscription.category else ""
        cat_icon = subscription.category.icon if subscription.category else "📁"
        category = QLabel(f"{cat_icon} {cat_name}")
        category.setStyleSheet("color: #cbd5e1; font-size: 12px; font-weight: 500;")

        event_label = EVENT_LABELS.get(subscription.event_type, "Event")
        if next_event:
            if next_event.date() == datetime.now(next_event.tzinfo).date():
                when = f"Today {next_event.strftime('%I:%M %p')}"
            else:
                when = next_event.strftime("%d %b · %I:%M %p")
            detail = QLabel(f"{event_label} · {when}")
        else:
            detail = QLabel(event_label)
        detail.setStyleSheet("color: #a5b4fc; font-size: 12px; font-weight: 600;")

        info.addWidget(name)
        info.addWidget(category)
        info.addWidget(detail)

        edit_btn = QPushButton("Edit")
        edit_btn.setProperty("class", "secondary")
        edit_btn.setFixedWidth(72)
        edit_btn.setCursor(Qt.CursorShape.PointingHandCursor)
        edit_btn.clicked.connect(lambda: self.edit_requested.emit(subscription.id))

        layout.addLayout(info, 1)
        layout.addWidget(edit_btn)

    def mousePressEvent(self, event):
        if event.button() == Qt.MouseButton.LeftButton:
            self.clicked.emit(self.subscription.id)
        super().mousePressEvent(event)
