from __future__ import annotations

from PySide6.QtCore import Qt, Signal
from PySide6.QtWidgets import (
    QComboBox,
    QHBoxLayout,
    QLineEdit,
    QPushButton,
    QScrollArea,
    QVBoxLayout,
    QWidget,
)

from app.database.models.subscription import Subscription
from app.services.search_service import SearchService
from app.services.subscription_service import SubscriptionService
from app.ui.widgets.empty_state import EmptyState
from app.ui.widgets.subscription_card import SubscriptionCard


class SubscriptionsPage(QWidget):
    edit_requested = Signal(int)

    def __init__(
        self,
        subscription_service: SubscriptionService,
        search_service: SearchService,
        parent=None,
    ):
        super().__init__(parent)
        self.subscription_service = subscription_service
        self.search_service = search_service

        layout = QVBoxLayout(self)
        layout.setContentsMargins(24, 24, 24, 24)

        header = QHBoxLayout()
        title = QWidget()
        title_layout = QVBoxLayout(title)
        title_layout.setContentsMargins(0, 0, 0, 0)
        from PySide6.QtWidgets import QLabel

        tl = QLabel("Subscriptions")
        tl.setStyleSheet("font-size: 26px; font-weight: 800; color: #f8fafc;")
        title_layout.addWidget(tl)
        header.addWidget(title)
        header.addStretch()

        self.add_btn = QPushButton("+ Add subscription")
        self.add_btn.setCursor(Qt.CursorShape.PointingHandCursor)
        header.addWidget(self.add_btn)
        layout.addLayout(header)

        toolbar = QHBoxLayout()
        toolbar.setSpacing(10)
        self.search_edit = QLineEdit()
        self.search_edit.setPlaceholderText("🔎 Search subscriptions")
        self.search_edit.setClearButtonEnabled(True)
        self.search_edit.textChanged.connect(self.refresh)
        self.search_edit.setStyleSheet(
            "QLineEdit { background: rgba(15, 23, 42, 0.9); border: 1px solid rgba(148, 163, 184, 0.2); "
            "border-radius: 12px; padding: 10px 14px; }"
            "QLineEdit:focus { border-color: rgba(99, 102, 241, 0.9); }"
        )

        self.filter_combo = QComboBox()
        for f in [
            "All", "Today", "Tomorrow", "This Week", "This Month",
            "Upcoming", "Overdue", "Active", "Expired", "Cancelled",
        ]:
            self.filter_combo.addItem(f)
        self.filter_combo.currentTextChanged.connect(self.refresh)

        self.sort_combo = QComboBox()
        for s in ["Nearest", "Name", "Price"]:
            self.sort_combo.addItem(s)
        self.sort_combo.currentTextChanged.connect(self.refresh)

        toolbar.addWidget(self.search_edit, 1)
        toolbar.addWidget(self.filter_combo)
        toolbar.addWidget(self.sort_combo)
        layout.addLayout(toolbar)

        scroll = QScrollArea()
        scroll.setWidgetResizable(True)
        scroll.setFrameShape(QScrollArea.Shape.NoFrame if hasattr(QScrollArea, "Shape") else 0)
        from PySide6.QtWidgets import QFrame

        scroll.setFrameShape(QFrame.Shape.NoFrame)
        self.list_widget = QWidget()
        self.list_layout = QVBoxLayout(self.list_widget)
        self.list_layout.setAlignment(Qt.AlignmentFlag.AlignTop)
        scroll.setWidget(self.list_widget)
        layout.addWidget(scroll, 1)

    def refresh(self):
        query = self.search_edit.text()
        subs = self.search_service.search(query)
        subs = self.search_service.filter_subscriptions(subs, self.filter_combo.currentText())
        subs = self.search_service.sort_subscriptions(subs, self.sort_combo.currentText())

        while self.list_layout.count():
            item = self.list_layout.takeAt(0)
            if item.widget():
                item.widget().deleteLater()

        if not subs:
            self.list_layout.addWidget(EmptyState("No subscriptions found"))
            return

        for sub in subs:
            nxt = self.subscription_service.get_next_event(sub)
            card = SubscriptionCard(sub, nxt)
            card.edit_requested.connect(self.edit_requested.emit)
            self.list_layout.addWidget(card)
