from PySide6.QtCore import Signal
from PySide6.QtWidgets import QHBoxLayout, QLabel, QPushButton, QScrollArea, QVBoxLayout, QWidget

from app.services.category_service import CategoryService
from app.services.custom_field_service import CustomFieldService
from app.ui.widgets.category_card import CategoryCard
from app.ui.widgets.empty_state import EmptyState


class CategoriesPage(QWidget):
    edit_requested = Signal(int)
    fields_requested = Signal(int)

    def __init__(
        self,
        category_service: CategoryService,
        field_service: CustomFieldService,
        parent=None,
    ):
        super().__init__(parent)
        self.category_service = category_service
        self.field_service = field_service

        layout = QVBoxLayout(self)
        layout.setContentsMargins(24, 24, 24, 24)

        header = QHBoxLayout()
        title = QLabel("Categories")
        title.setStyleSheet("font-size: 24px; font-weight: 700; color: #f8fafc;")
        header.addWidget(title)
        header.addStretch()
        self.add_btn = QPushButton("+ Add Category")
        header.addWidget(self.add_btn)
        layout.addLayout(header)

        from PySide6.QtWidgets import QFrame

        scroll = QScrollArea()
        scroll.setWidgetResizable(True)
        scroll.setFrameShape(QFrame.Shape.NoFrame)
        self.list_widget = QWidget()
        self.list_layout = QVBoxLayout(self.list_widget)
        scroll.setWidget(self.list_widget)
        layout.addWidget(scroll, 1)

    def refresh(self):
        while self.list_layout.count():
            item = self.list_layout.takeAt(0)
            if item.widget():
                item.widget().deleteLater()

        categories = self.category_service.list_all()
        if not categories:
            self.list_layout.addWidget(EmptyState("No categories"))
            return

        for cat in categories:
            count = self.category_service.subscription_count(cat.id)
            card = CategoryCard(cat, count)
            card.edit_requested.connect(self.edit_requested.emit)
            card.fields_requested.connect(self.fields_requested.emit)
            self.list_layout.addWidget(card)

            fields = self.field_service.list_by_category(cat.id)
            if fields:
                from PySide6.QtWidgets import QLabel

                fields_label = QLabel(
                    "  Custom fields: " + ", ".join(f.name for f in fields)
                )
                fields_label.setStyleSheet("color: #64748b; font-size: 11px; margin-left: 12px;")
                self.list_layout.addWidget(fields_label)
