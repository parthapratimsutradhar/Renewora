from PySide6.QtWidgets import (
    QCheckBox,
    QComboBox,
    QDialog,
    QFormLayout,
    QHBoxLayout,
    QLineEdit,
    QPushButton,
    QSpinBox,
    QVBoxLayout,
)

from app.database.models.custom_field import CustomField
from app.domain.enums import FieldType


class CustomFieldDialog(QDialog):
    def __init__(self, field: CustomField | None = None, parent=None):
        super().__init__(parent)
        self.setWindowTitle("Edit Custom Field" if field else "Add Custom Field")
        self.setMinimumWidth(400)

        layout = QVBoxLayout(self)
        form = QFormLayout()

        self.name_edit = QLineEdit(field.name if field else "")
        self.type_combo = QComboBox()
        for ft in FieldType:
            self.type_combo.addItem(ft.value.replace("_", " ").title(), ft.value)
        if field:
            idx = self.type_combo.findData(field.field_type)
            if idx >= 0:
                self.type_combo.setCurrentIndex(idx)

        self.required_check = QCheckBox("Required")
        self.required_check.setChecked(field.required if field else False)
        self.sort_spin = QSpinBox()
        self.sort_spin.setRange(0, 999)
        self.sort_spin.setValue(field.sort_order if field else 0)

        form.addRow("Name", self.name_edit)
        form.addRow("Type", self.type_combo)
        form.addRow("", self.required_check)
        form.addRow("Sort order", self.sort_spin)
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
            "name": self.name_edit.text().strip(),
            "field_type": self.type_combo.currentData(),
            "required": self.required_check.isChecked(),
            "sort_order": self.sort_spin.value(),
        }
