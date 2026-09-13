"""Application configuration and paths."""

from __future__ import annotations

import json
import os
from dataclasses import asdict, dataclass, field
from pathlib import Path


APP_NAME = "Renewora"
APP_VERSION = "1.0.0"


def _default_data_dir() -> Path:
    appdata = os.environ.get("APPDATA")
    if appdata:
        return Path(appdata) / APP_NAME
    return Path.home() / APP_NAME


@dataclass
class Settings:
    data_dir: Path = field(default_factory=_default_data_dir)
    theme: str = "system"
    start_minimized: bool = False
    start_with_windows: bool = False
    notifications_enabled: bool = True
    notification_sound: bool = True
    default_reminder_offset_value: int = 1
    default_reminder_offset_unit: str = "DAYS"
    auto_backup_on_exit: bool = False
    auto_backup_keep_count: int = 10

    @property
    def db_path(self) -> Path:
        return self.data_dir / "renewora.db"

    @property
    def logs_dir(self) -> Path:
        return self.data_dir / "logs"

    @property
    def log_path(self) -> Path:
        return self.logs_dir / "renewora.log"

    @property
    def backups_dir(self) -> Path:
        return self.data_dir / "backups"

    @property
    def config_path(self) -> Path:
        return self.data_dir / "config.json"

    def ensure_dirs(self) -> None:
        self.data_dir.mkdir(parents=True, exist_ok=True)
        self.logs_dir.mkdir(parents=True, exist_ok=True)
        self.backups_dir.mkdir(parents=True, exist_ok=True)

    def save(self) -> None:
        self.ensure_dirs()
        payload = {
            "theme": self.theme,
            "start_minimized": self.start_minimized,
            "start_with_windows": self.start_with_windows,
            "notifications_enabled": self.notifications_enabled,
            "notification_sound": self.notification_sound,
            "default_reminder_offset_value": self.default_reminder_offset_value,
            "default_reminder_offset_unit": self.default_reminder_offset_unit,
            "auto_backup_on_exit": self.auto_backup_on_exit,
            "auto_backup_keep_count": self.auto_backup_keep_count,
        }
        self.config_path.write_text(json.dumps(payload, indent=2), encoding="utf-8")

    @classmethod
    def load(cls, data_dir: Path | None = None) -> Settings:
        base = cls(data_dir=data_dir) if data_dir else cls()
        base.ensure_dirs()
        if not base.config_path.exists():
            base.save()
            return base
        try:
            raw = json.loads(base.config_path.read_text(encoding="utf-8"))
        except (json.JSONDecodeError, OSError):
            return base
        for key, value in raw.items():
            if hasattr(base, key):
                setattr(base, key, value)
        return base


_settings: Settings | None = None


def get_settings() -> Settings:
    global _settings
    if _settings is None:
        _settings = Settings.load()
    return _settings
