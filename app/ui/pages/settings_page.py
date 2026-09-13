from PySide6.QtCore import Signal
from PySide6.QtWidgets import (
    QCheckBox,
    QComboBox,
    QFormLayout,
    QHBoxLayout,
    QLabel,
    QPushButton,
    QSpinBox,
    QVBoxLayout,
    QWidget,
)

from app.config.settings import Settings, get_settings


class SettingsPage(QWidget):
    export_requested = Signal()
    import_requested = Signal()
    data_cleared = Signal()

    def __init__(self, parent=None):
        super().__init__(parent)
        self.settings = get_settings()

        layout = QVBoxLayout(self)
        layout.setContentsMargins(24, 24, 24, 24)

        title = QLabel("Settings")
        title.setStyleSheet("font-size: 24px; font-weight: 700; color: #f8fafc;")
        layout.addWidget(title)

        form = QFormLayout()

        self.theme_combo = QComboBox()
        self.theme_combo.addItems(["system", "dark", "light"])
        idx = self.theme_combo.findText(self.settings.theme)
        if idx >= 0:
            self.theme_combo.setCurrentIndex(idx)

        self.start_minimized = QCheckBox("Start minimized")
        self.start_minimized.setChecked(self.settings.start_minimized)

        self.start_with_windows = QCheckBox("Start with Windows")
        self.start_with_windows.setChecked(self.settings.start_with_windows)

        self.notifications_enabled = QCheckBox("Enable notifications")
        self.notifications_enabled.setChecked(self.settings.notifications_enabled)

        self.notification_sound = QCheckBox("Notification sound")
        self.notification_sound.setChecked(self.settings.notification_sound)

        self.auto_backup = QCheckBox("Backup on application exit")
        self.auto_backup.setChecked(self.settings.auto_backup_on_exit)

        self.backup_keep = QSpinBox()
        self.backup_keep.setRange(1, 50)
        self.backup_keep.setValue(self.settings.auto_backup_keep_count)

        form.addRow("Theme", self.theme_combo)
        form.addRow("", self.start_minimized)
        form.addRow("", self.start_with_windows)
        form.addRow("Notifications", self.notifications_enabled)
        form.addRow("", self.notification_sound)
        form.addRow("Auto backup", self.auto_backup)
        form.addRow("Keep backups", self.backup_keep)
        layout.addLayout(form)

        backup_row = QHBoxLayout()
        export_btn = QPushButton("Export Data")
        export_btn.clicked.connect(self.export_requested.emit)
        import_btn = QPushButton("Import Data")
        import_btn.setProperty("class", "secondary")
        import_btn.clicked.connect(self.import_requested.emit)
        backup_row.addWidget(export_btn)
        backup_row.addWidget(import_btn)
        backup_row.addStretch()
        layout.addLayout(backup_row)

        data_label = QLabel(f"Database: {self.settings.db_path}")
        data_label.setStyleSheet("color: #64748b; font-size: 11px;")
        layout.addWidget(data_label)

        save_btn = QPushButton("Save Settings")
        save_btn.clicked.connect(self._save)
        layout.addWidget(save_btn)

        from app import __version__

        about = QLabel(f"Renewora v{__version__}")
        about.setStyleSheet("color: #64748b; margin-top: 16px;")
        layout.addWidget(about)
        layout.addStretch()

    def _save(self):
        self.settings.theme = self.theme_combo.currentText()
        self.settings.start_minimized = self.start_minimized.isChecked()
        self.settings.start_with_windows = self.start_with_windows.isChecked()
        self.settings.notifications_enabled = self.notifications_enabled.isChecked()
        self.settings.notification_sound = self.notification_sound.isChecked()
        self.settings.auto_backup_on_exit = self.auto_backup.isChecked()
        self.settings.auto_backup_keep_count = self.backup_keep.value()
        self.settings.save()
        self._update_startup()

    def _update_startup(self):
        try:
            import winreg

            key_path = r"Software\Microsoft\Windows\CurrentVersion\Run"
            with winreg.OpenKey(winreg.HKEY_CURRENT_USER, key_path, 0, winreg.KEY_SET_VALUE) as key:
                if self.settings.start_with_windows:
                    import sys

                    exe = sys.executable
                    script = str(__import__("pathlib").Path(__file__).resolve().parents[3] / "run.py")
                    winreg.SetValueEx(key, "Renewora", 0, winreg.REG_SZ, f'"{exe}" "{script}"')
                else:
                    try:
                        winreg.DeleteValue(key, "Renewora")
                    except FileNotFoundError:
                        pass
        except OSError:
            pass

    def get_settings(self) -> Settings:
        return self.settings
