from __future__ import annotations

from pathlib import Path

from sqlalchemy.orm import Session

from app.backup.importer import ImportMode, import_backup, load_backup_file
from app.backup.backup_schema import ReneworaBackup


class ImportService:
    def __init__(self, session: Session) -> None:
        self.session = session

    def preview(self, path: Path) -> ReneworaBackup:
        return load_backup_file(path)

    def import_from_path(self, path: Path, mode: ImportMode) -> ReneworaBackup:
        backup = load_backup_file(path)
        import_backup(self.session, backup, mode)
        return backup
