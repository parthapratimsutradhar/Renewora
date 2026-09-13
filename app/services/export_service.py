from __future__ import annotations

from datetime import datetime
from pathlib import Path

from sqlalchemy.orm import Session

from app.backup.exporter import export_to_file
from app.config.settings import get_settings


class ExportService:
    def __init__(self, session: Session) -> None:
        self.session = session

    def export_to_path(self, path: Path):
        return export_to_file(self.session, path)

    def auto_backup(self) -> Path | None:
        settings = get_settings()
        if not settings.auto_backup_on_exit:
            return None
        settings.ensure_dirs()
        timestamp = datetime.now().strftime("%Y-%m-%d")
        path = settings.backups_dir / f"renewora-{timestamp}.json"
        export_to_file(self.session, path)
        self._prune_old_backups(settings.backups_dir, settings.auto_backup_keep_count)
        return path

    def _prune_old_backups(self, directory: Path, keep: int) -> None:
        files = sorted(directory.glob("renewora-*.json"), key=lambda p: p.stat().st_mtime, reverse=True)
        for old in files[keep:]:
            old.unlink(missing_ok=True)
