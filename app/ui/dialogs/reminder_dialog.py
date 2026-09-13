from PySide6.QtWidgets import (
    QCheckBox,
    QComboBox,
    QDialog,
    QFormLayout,
    QHBoxLayout,
    QPushButton,
    QSpinBox,
    QVBoxLayout,
)

from app.database.models.reminder import Reminder
from app.domain.enums import OffsetUnit, TriggerType


class ReminderDialog(QDialog):
    def __init__(self, reminder: Reminder | None = None, parent=None):
        super().__init__(parent)
        self.setWindowTitle("Edit Reminder" if reminder else "Add Reminder")
        self.setMinimumWidth(360)

        layout = QVBoxLayout(self)
        form = QFormLayout()

        self.offset_spin = QSpinBox()
        self.offset_spin.setRange(0, 365)
        self.offset_spin.setValue(reminder.offset_value if reminder else 1)

        self.unit_combo = QComboBox()
        for unit in OffsetUnit:
            self.unit_combo.addItem(unit.value.title(), unit.value)
        if reminder:
            idx = self.unit_combo.findData(reminder.offset_unit)
            if idx >= 0:
                self.unit_combo.setCurrentIndex(idx)

        self.trigger_combo = QComboBox()
        for tt in TriggerType:
            self.trigger_combo.addItem(tt.value.title(), tt.value)
        if reminder:
            idx = self.trigger_combo.findData(reminder.trigger_type)
            if idx >= 0:
                self.trigger_combo.setCurrentIndex(idx)

        self.enabled_check = QCheckBox("Enabled")
        self.enabled_check.setChecked(reminder.enabled if reminder else True)

        form.addRow("Offset", self.offset_spin)
        form.addRow("Unit", self.unit_combo)
        form.addRow("Trigger", self.trigger_combo)
        form.addRow("", self.enabled_check)
        layout.addLayout(form)

        buttons = QHBoxLayout()
        cancel = QPushButton("Cancel")
        cancel.setProperty("class", "secondary")
        cancel.clicked.connect(self.reject)
        save = QPushButton("Save")
        save.clicked.connect(self.accept)
        buttons.addStretch()
        buttons.addWidget(cancel)
        buttons.addWidget(save)
        layout.addLayout(buttons)

    def get_data(self) -> dict:
        return {
            "offset_value": self.offset_spin.value(),
            "offset_unit": self.unit_combo.currentData(),
            "trigger_type": self.trigger_combo.currentData(),
            "enabled": self.enabled_check.isChecked(),
        }
