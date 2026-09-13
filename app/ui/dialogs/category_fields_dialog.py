from __future__ import annotations

from PySide6.QtCore import Qt
from PySide6.QtWidgets import (
    QDialog,
    QHBoxLayout,
    QLabel,
    QListWidget,
    QListWidgetItem,
    QMessageBox,
    QPushButton,
    QVBoxLayout,
)

from app.database.models.category import Category
from app.services.custom_field_service import CustomFieldService
from app.ui.dialogs.confirmation_dialog import ConfirmationDialog
from app.ui.dialogs.custom_field_dialog import CustomFieldDialog


class CategoryFieldsDialog(QDialog):
    """Manage the fields that are available for subscriptions in one category."""

    def __init__(
        self,
        category: Category,
        field_service: CustomFieldService,
        parent=None,
    ):
        super().__init__(parent)
        self.category = category
        self.field_service = field_service
        self.setWindowTitle(f"{category.name} · Custom fields")
        self.setMinimumSize(520, 430)

        layout = QVBoxLayout(self)
        intro = QLabel(
            "Add information that every subscription in this category can store. "
            "Required fields will be highlighted when adding a subscription."
        )
        intro.setWordWrap(True)
        intro.setStyleSheet("color: #94a3b8; line-height: 1.4;")
        layout.addWidget(intro)

        self.fields_list = QListWidget()
        self.fields_list.setAlternatingRowColors(True)
        self.fields_list.itemDoubleClicked.connect(lambda _: self._edit_field())
        layout.addWidget(self.fields_list, 1)

        buttons = QHBoxLayout()
        self.add_btn = QPushButton("+ Add field")
        self.add_btn.clicked.connect(self._add_field)
        self.edit_btn = QPushButton("Edit")
        self.edit_btn.setProperty("class", "secondary")
        self.edit_btn.clicked.connect(self._edit_field)
        self.delete_btn = QPushButton("Delete")
        self.delete_btn.setProperty("class", "danger")
        self.delete_btn.clicked.connect(self._delete_field)
        close_btn = QPushButton("Done")
        close_btn.setProperty("class", "secondary")
        close_btn.clicked.connect(self.accept)
        buttons.addWidget(self.add_btn)
        buttons.addWidget(self.edit_btn)
        buttons.addWidget(self.delete_btn)
        buttons.addStretch()
        buttons.addWidget(close_btn)
        layout.addLayout(buttons)

        self._refresh()

    def _refresh(self) -> None:
        self.fields_list.clear()
        fields = self.field_service.list_by_category(self.category.id)
        if not fields:
            empty = QListWidgetItem("No custom fields yet. Add one to tailor this category.")
            empty.setFlags(Qt.ItemFlag.NoItemFlags)
            self.fields_list.addItem(empty)
            self.edit_btn.setEnabled(False)
            self.delete_btn.setEnabled(False)
            return

        for field in fields:
            required = " · Required" if field.required else ""
            label = f"{field.name}  ·  {field.field_type.replace('_', ' ').title()}{required}"
            item = QListWidgetItem(label)
            item.setData(Qt.ItemDataRole.UserRole, field.id)
            self.fields_list.addItem(item)
        self.fields_list.setCurrentRow(0)
        self.edit_btn.setEnabled(True)
        self.delete_btn.setEnabled(True)

    def _selected_field(self):
        item = self.fields_list.currentItem()
        if not item:
            return None
        field_id = item.data(Qt.ItemDataRole.UserRole)
        if field_id is None:
            return None
        return self.field_service.get(field_id)

    def _add_field(self) -> None:
        dialog = CustomFieldDialog(parent=self)
        if not dialog.exec():
            return
        data = dialog.get_data()
        if not data["name"]:
            QMessageBox.warning(self, "Invalid field", "Please enter a field name.")
            return
        try:
            self.field_service.create(self.category.id, **data)
        except ValueError as exc:
            QMessageBox.warning(self, "Unable to add field", str(exc))
            return
        self._refresh()

    def _edit_field(self) -> None:
        field = self._selected_field()
        if not field:
            return
        dialog = CustomFieldDialog(field, parent=self)
        if not dialog.exec():
            return
        data = dialog.get_data()
        if not data["name"]:
            QMessageBox.warning(self, "Invalid field", "Please enter a field name.")
            return
        try:
            self.field_service.update(field.id, **data)
        except ValueError as exc:
            QMessageBox.warning(self, "Unable to update field", str(exc))
            return
        self._refresh()

    def _delete_field(self) -> None:
        field = self._selected_field()
        if not field:
            return
        confirm = ConfirmationDialog(
            "Delete custom field",
            f"Delete '{field.name}'? Existing values for this field will also be removed.",
            self,
        )
        if not confirm.exec() or not confirm.confirmed:
            return
        try:
            self.field_service.delete(field.id)
        except ValueError as exc:
            QMessageBox.warning(self, "Unable to delete field", str(exc))
            return
        self._refresh()
