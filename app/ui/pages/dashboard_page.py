from __future__ import annotations

from datetime import datetime

from PySide6.QtCore import Qt
from PySide6.QtWidgets import QFrame, QGridLayout, QHBoxLayout, QLabel, QScrollArea, QVBoxLayout, QWidget

from app.services.subscription_service import SubscriptionService
from app.ui.widgets.empty_state import EmptyState
from app.ui.widgets.subscription_card import SubscriptionCard


def _greeting() -> str:
    hour = datetime.now().hour
    if hour < 12:
        return "Good morning"
    if hour < 17:
        return "Good afternoon"
    return "Good evening"


class DashboardPage(QWidget):
    def __init__(self, subscription_service: SubscriptionService, parent=None):
        super().__init__(parent)
        self.subscription_service = subscription_service

        self.layout_root = QVBoxLayout(self)
        self.layout_root.setContentsMargins(24, 24, 24, 24)
        self.layout_root.setSpacing(16)

        header = QLabel(f"{_greeting()} 👋")
        header.setProperty("class", "title")
        header.setStyleSheet(
            "font-size: 26px; font-weight: 800; color: #f8fafc; margin-bottom: 4px;"
        )
        self.layout_root.addWidget(header)

        self.stats_layout = QHBoxLayout()
        self.stats_layout.setSpacing(12)
        self.stat_labels: dict[str, QLabel] = {}
        for key, label in [
            ("active", "Active"),
            ("this_week", "This Week"),
            ("today", "Today"),
            ("overdue", "Overdue"),
        ]:
            card = QFrame()
            card.setProperty("class", "stat-card")
            card.setStyleSheet(
                "QFrame { background: qlineargradient(x1:0, y1:0, x2:1, y2:1, "
                "stop:0 rgba(30, 41, 59, 0.96), stop:1 rgba(15, 23, 42, 0.92)); "
                "border: 1px solid rgba(148, 163, 184, 0.18); border-radius: 14px; "
                "padding: 14px; min-width: 110px; }"
            )
            cl = QVBoxLayout(card)
            val = QLabel("0")
            val.setStyleSheet("font-size: 30px; font-weight: 800; color: #a5b4fc;")
            lbl = QLabel(label)
            lbl.setStyleSheet("font-size: 12px; color: #94a3b8; letter-spacing: 0.4px;")
            cl.addWidget(val)
            cl.addWidget(lbl)
            self.stat_labels[key] = val
            self.stats_layout.addWidget(card)
        self.stats_layout.addStretch()
        self.layout_root.addLayout(self.stats_layout)

        upcoming_label = QLabel("Upcoming reminders")
        upcoming_label.setStyleSheet("font-size: 16px; font-weight: 700; color: #f8fafc; margin-top: 8px;")
        self.layout_root.addWidget(upcoming_label)

        scroll = QScrollArea()
        scroll.setWidgetResizable(True)
        scroll.setFrameShape(QFrame.Shape.NoFrame)
        self.list_widget = QWidget()
        self.list_layout = QVBoxLayout(self.list_widget)
        self.list_layout.setAlignment(Qt.AlignmentFlag.AlignTop)
        scroll.setWidget(self.list_widget)
        self.layout_root.addWidget(scroll, 1)

    def refresh(self):
        stats = self.subscription_service.get_dashboard_stats()
        for key, label in self.stat_labels.items():
            label.setText(str(stats.get(key, 0)))

        while self.list_layout.count():
            item = self.list_layout.takeAt(0)
            if item.widget():
                item.widget().deleteLater()

        upcoming = self.subscription_service.get_upcoming(limit=20)
        if not upcoming:
            self.list_layout.addWidget(
                EmptyState("No upcoming events", "Add a subscription to get started.")
            )
            return

        for sub, nxt in upcoming:
            card = SubscriptionCard(sub, nxt)
            self.list_layout.addWidget(card)
