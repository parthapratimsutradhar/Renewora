from PySide6.QtCore import Qt
from PySide6.QtWidgets import QLabel, QVBoxLayout, QWidget


class EmptyState(QWidget):
    def __init__(self, title: str, subtitle: str = "", parent=None):
        super().__init__(parent)
        layout = QVBoxLayout(self)
        layout.setAlignment(Qt.AlignmentFlag.AlignCenter)

        title_label = QLabel(title)
        title_label.setProperty("class", "subtitle")
        title_label.setAlignment(Qt.AlignmentFlag.AlignCenter)
        title_label.setStyleSheet(
            "font-size: 18px; color: #e2e8f0; font-weight: 700; padding: 10px 18px; "
            "background: rgba(15, 23, 42, 0.55); border: 1px solid rgba(148, 163, 184, 0.18); "
            "border-radius: 12px;"
        )

        sub_label = QLabel(subtitle)
        sub_label.setAlignment(Qt.AlignmentFlag.AlignCenter)
        sub_label.setStyleSheet("color: #94a3b8; font-size: 12px; margin-top: 4px;")

        layout.addWidget(title_label)
        if subtitle:
            layout.addWidget(sub_label)
