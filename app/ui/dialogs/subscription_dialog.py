from __future__ import annotations

from datetime import date, time

from PySide6.QtCore import QDate, QTime
from PySide6.QtWidgets import (
    QCheckBox,
    QComboBox,
    QDateEdit,
    QDialog,
    QDoubleSpinBox,
    QFormLayout,
    QHBoxLayout,
    QLabel,
    QLineEdit,
    QPushButton,
    QScrollArea,
    QTimeEdit,
    QVBoxLayout,
    QWidget,
)

from app.database.models.subscription import Subscription
from app.domain.enums import EventType, RecurrenceType, SubscriptionStatus
from app.services.category_service import CategoryService
from app.services.custom_field_service import CustomFieldService


class SubscriptionDialog(QDialog):
    def __init__(
        self,
        category_service: CategoryService,
        field_service: CustomFieldService,
        subscription: Subscription | None = None,
        parent=None,
    ):
        super().__init__(parent)
        self.category_service = category_service
        self.field_service = field_service
        self.subscription = subscription
        self.setWindowTitle("Edit Subscription" if subscription else "Add Subscription")
        self.setMinimumSize(480, 560)

        self._field_edits: dict[int, QLineEdit] = {}
        self._reminder_checks: list[tuple[QCheckBox, dict]] = []

        outer = QVBoxLayout(self)
        scroll = QScrollArea()
        scroll.setWidgetResizable(True)
        container = QWidget()
        layout = QVBoxLayout(container)
        form = QFormLayout()

        self.category_combo = QComboBox()
        for cat in category_service.list_all():
            self.category_combo.addItem(f"{cat.icon} {cat.name}", cat.id)
        if subscription:
            idx = self.category_combo.findData(subscription.category_id)
            if idx >= 0:
                self.category_combo.setCurrentIndex(idx)
        self.category_combo.currentIndexChanged.connect(self._reload_custom_fields)

        self.name_edit = QLineEdit(subscription.name if subscription else "")
        self.desc_edit = QLineEdit(subscription.description or "" if subscription else "")

        self.event_combo = QComboBox()
        for et in EventType:
            self.event_combo.addItem(et.value.title(), et.value)
        if subscription:
            idx = self.event_combo.findData(subscription.event_type)
            if idx >= 0:
                self.event_combo.setCurrentIndex(idx)

        self.date_edit = QDateEdit()
        self.date_edit.setCalendarPopup(True)
        if subscription:
            self.date_edit.setDate(QDate(subscription.event_date))
        else:
            self.date_edit.setDate(QDate.currentDate())

        self.time_edit = QTimeEdit()
        self.time_edit.setDisplayFormat("hh:mm AP")
        if subscription and subscription.event_time:
            t = subscription.event_time
            self.time_edit.setTime(QTime(t.hour, t.minute))
        else:
            self.time_edit.setTime(QTime(9, 0))

        self.recurrence_combo = QComboBox()
        for rt in RecurrenceType:
            self.recurrence_combo.addItem(rt.value.replace("_", " ").title(), rt.value)
        if subscription:
            idx = self.recurrence_combo.findData(subscription.recurrence_type)
            if idx >= 0:
                self.recurrence_combo.setCurrentIndex(idx)

        self.status_combo = QComboBox()
        for st in SubscriptionStatus:
            self.status_combo.addItem(st.value.title(), st.value)
        if subscription:
            idx = self.status_combo.findData(subscription.status)
            if idx >= 0:
                self.status_combo.setCurrentIndex(idx)

        self.price_spin = QDoubleSpinBox()
        self.price_spin.setRange(0, 999999)
        self.price_spin.setDecimals(2)
        if subscription and subscription.price:
            self.price_spin.setValue(float(subscription.price))

        self.currency_edit = QLineEdit(subscription.currency if subscription else "INR")
        self.website_edit = QLineEdit(subscription.website or "" if subscription else "")

        form.addRow("Category", self.category_combo)
        form.addRow("Name", self.name_edit)
        form.addRow("Description", self.desc_edit)
        form.addRow("Event", self.event_combo)
        form.addRow("Date", self.date_edit)
        form.addRow("Time", self.time_edit)
        form.addRow("Recurrence", self.recurrence_combo)
        form.addRow("Status", self.status_combo)
        form.addRow("Price", self.price_spin)
        form.addRow("Currency", self.currency_edit)
        form.addRow("Website", self.website_edit)
        layout.addLayout(form)

        self.fields_label = QLabel("Custom fields")
        self.fields_label.setStyleSheet("font-weight: 600; margin-top: 8px;")
        layout.addWidget(self.fields_label)
        self.fields_container = QVBoxLayout()
        layout.addLayout(self.fields_container)

        reminders_label = QLabel("Reminders")
        reminders_label.setStyleSheet("font-weight: 600; margin-top: 8px;")
        layout.addWidget(reminders_label)
        self.reminders_container = QVBoxLayout()
        layout.addLayout(self.reminders_container)
        self._add_default_reminders(subscription)
        layout.addStretch()

        scroll.setWidget(container)
        outer.addWidget(scroll)

        buttons = QHBoxLayout()
        cancel = QPushButton("Cancel")
        cancel.setProperty("class", "secondary")
        cancel.clicked.connect(self.reject)
        save = QPushButton("Save")
        save.clicked.connect(self.accept)
        buttons.addStretch()
        buttons.addWidget(cancel)
        buttons.addWidget(save)
        outer.addLayout(buttons)

        self._reload_custom_fields()

    def _add_default_reminders(self, subscription: Subscription | None) -> None:
        presets = [
            ("10 minutes before", {"offset_value": 10, "offset_unit": "MINUTES"}),
            ("1 hour before", {"offset_value": 1, "offset_unit": "HOURS"}),
            ("1 day before", {"offset_value": 1, "offset_unit": "DAYS"}),
            ("At event time", {"offset_value": 0, "offset_unit": "MINUTES", "trigger_type": "AT"}),
        ]
        existing = set()
        if subscription:
            for r in subscription.reminders:
                existing.add((r.offset_value, r.offset_unit, r.trigger_type))

        for label, data in presets:
            cb = QCheckBox(label)
            key = (data["offset_value"], data["offset_unit"], data.get("trigger_type", "BEFORE"))
            if subscription and key in existing:
                cb.setChecked(True)
            elif not subscription and label == "1 day before":
                cb.setChecked(True)
            self.reminders_container.addWidget(cb)
            self._reminder_checks.append((cb, data))

    def _reload_custom_fields(self):
        while self.fields_container.count():
            item = self.fields_container.takeAt(0)
            if item.widget():
                item.widget().deleteLater()
        self._field_edits.clear()

        cat_id = self.category_combo.currentData()
        if not cat_id:
            return

        values = {}
        if self.subscription:
            for v in self.subscription.custom_field_values:
                values[v.field_id] = v.value or ""

        for field in self.field_service.list_by_category(cat_id):
            row = QHBoxLayout()
            label = QLabel(field.name)
            label.setFixedWidth(120)
            edit = QLineEdit(values.get(field.id, ""))
            self._field_edits[field.id] = edit
            row.addWidget(label)
            row.addWidget(edit)
            wrapper = QWidget()
            wrapper.setLayout(row)
            self.fields_container.addWidget(wrapper)

    def get_data(self) -> dict:
        qd = self.date_edit.date()
        qt = self.time_edit.time()
        price = self.price_spin.value()
        return {
            "category_id": self.category_combo.currentData(),
            "name": self.name_edit.text().strip(),
            "description": self.desc_edit.text().strip() or None,
            "event_type": self.event_combo.currentData(),
            "event_date": date(qd.year(), qd.month(), qd.day()),
            "event_time": time(qt.hour(), qt.minute()),
            "recurrence_type": self.recurrence_combo.currentData(),
            "recurrence_interval": 1,
            "status": self.status_combo.currentData(),
            "price": price if price > 0 else None,
            "currency": self.currency_edit.text().strip() or "INR",
            "website": self.website_edit.text().strip() or None,
            "custom_fields": {fid: edit.text() for fid, edit in self._field_edits.items()},
            "reminders": [data for cb, data in self._reminder_checks if cb.isChecked()],
        }
