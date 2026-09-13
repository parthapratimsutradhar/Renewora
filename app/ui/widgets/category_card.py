from PySide6.QtCore import Qt, Signal
from PySide6.QtWidgets import QFrame, QHBoxLayout, QLabel, QPushButton, QVBoxLayout

from app.database.models.category import Category


class CategoryCard(QFrame):
    edit_requested = Signal(int)
    fields_requested = Signal(int)

    def __init__(self, category: Category, count: int = 0, parent=None):
        super().__init__(parent)
        self.setStyleSheet(
            "QFrame { background: qlineargradient(x1:0, y1:0, x2:1, y2:1, "
            "stop:0 rgba(30, 41, 59, 0.96), stop:1 rgba(15, 23, 42, 0.9)); "
            "border: 1px solid rgba(148, 163, 184, 0.18); border-radius: 16px; padding: 2px; }"
            "QFrame:hover { border-color: rgba(129, 140, 248, 0.8); }"
        )

        layout = QHBoxLayout(self)
        layout.setContentsMargins(18, 14, 14, 14)
        layout.setSpacing(10)
        info = QVBoxLayout()

        name = QLabel(f"{category.icon}  {category.name}")
        name.setStyleSheet("font-size: 15px; font-weight: 700; color: #f8fafc;")

        count_label = QLabel(f"{count} subscription{'s' if count != 1 else ''}")
        count_label.setStyleSheet("color: #94a3b8; font-size: 12px;")

        info.addWidget(name)
        info.addWidget(count_label)

        fields_btn = QPushButton("Fields")
        fields_btn.setProperty("class", "secondary")
        fields_btn.setCursor(Qt.CursorShape.PointingHandCursor)
        fields_btn.clicked.connect(lambda: self.fields_requested.emit(category.id))

        edit_btn = QPushButton("Edit")
        edit_btn.setProperty("class", "secondary")
        edit_btn.setCursor(Qt.CursorShape.PointingHandCursor)
        edit_btn.clicked.connect(lambda: self.edit_requested.emit(category.id))

        layout.addLayout(info, 1)
        layout.addWidget(fields_btn)
        layout.addWidget(edit_btn)
