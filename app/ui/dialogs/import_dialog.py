from PySide6.QtWidgets import (
    QDialog,
    QHBoxLayout,
    QLabel,
    QPushButton,
    QRadioButton,
    QVBoxLayout,
)

from app.backup.backup_schema import ReneworaBackup


class ImportDialog(QDialog):
    def __init__(self, backup: ReneworaBackup, parent=None):
        super().__init__(parent)
        self.setWindowTitle("Import Backup")
        self.setMinimumWidth(420)
        self._mode = "REPLACE"

        layout = QVBoxLayout(self)

        layout.addWidget(QLabel("Backup detected"))
        layout.addWidget(QLabel(f"Version: {backup.version}"))
        layout.addWidget(QLabel(f"Created: {backup.exported_at.strftime('%d %b %Y %H:%M')}"))
        layout.addWidget(QLabel(f"Categories: {len(backup.categories)}"))
        layout.addWidget(QLabel(f"Subscriptions: {len(backup.subscriptions)}"))
        layout.addWidget(QLabel(f"Reminders: {len(backup.reminders)}"))
        layout.addWidget(QLabel("\nWhat do you want to do?"))

        self.replace_radio = QRadioButton("Replace existing data")
        self.merge_radio = QRadioButton("Merge with existing data")
        self.replace_radio.setChecked(True)
        layout.addWidget(self.replace_radio)
        layout.addWidget(self.merge_radio)

        buttons = QHBoxLayout()
        cancel = QPushButton("Cancel")
        cancel.setProperty("class", "secondary")
        cancel.clicked.connect(self.reject)
        import_btn = QPushButton("Import")
        import_btn.clicked.connect(self.accept)
        buttons.addStretch()
        buttons.addWidget(cancel)
        buttons.addWidget(import_btn)
        layout.addLayout(buttons)

    def get_mode(self) -> str:
        return "MERGE" if self.merge_radio.isChecked() else "REPLACE"
