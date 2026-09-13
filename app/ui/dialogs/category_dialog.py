from PySide6.QtWidgets import (
    QDialog,
    QFormLayout,
    QHBoxLayout,
    QLineEdit,
    QPushButton,
    QSpinBox,
    QVBoxLayout,
)

from app.database.models.category import Category


class CategoryDialog(QDialog):
    def __init__(self, category: Category | None = None, parent=None):
        super().__init__(parent)
        self.category = category
        self.setWindowTitle("Edit Category" if category else "Add Category")
        self.setMinimumWidth(400)

        layout = QVBoxLayout(self)
        form = QFormLayout()

        self.name_edit = QLineEdit(category.name if category else "")
        self.icon_edit = QLineEdit(category.icon if category else "📁")
        self.color_edit = QLineEdit(category.color if category else "#6366f1")
        self.sort_spin = QSpinBox()
        self.sort_spin.setRange(0, 999)
        self.sort_spin.setValue(category.sort_order if category else 0)

        form.addRow("Name", self.name_edit)
        form.addRow("Icon", self.icon_edit)
        form.addRow("Color", self.color_edit)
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
            "icon": self.icon_edit.text().strip() or "📁",
            "color": self.color_edit.text().strip() or "#6366f1",
            "sort_order": self.sort_spin.value(),
        }
