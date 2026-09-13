#!/usr/bin/env python3
"""Renewora application entry point."""

from __future__ import annotations

import sys
from pathlib import Path

ROOT = Path(__file__).resolve().parent
if str(ROOT) not in sys.path:
    sys.path.insert(0, str(ROOT))

from PySide6.QtWidgets import QApplication

from app.bootstrap import bootstrap_database
from app.config.settings import get_settings
from app.logging_config import setup_logging
from app.scheduler.reminder_scheduler import ReminderScheduler
from app.ui.main_window import MainWindow


def load_stylesheet(app: QApplication) -> None:
    theme_path = ROOT / "app" / "ui" / "styles" / "theme.qss"
    if theme_path.exists():
        app.setStyleSheet(theme_path.read_text(encoding="utf-8"))


def main() -> int:
    logger = setup_logging()
    logger.info("Application started")

    settings = get_settings()
    settings.ensure_dirs()

    bootstrap_database()
    logger.info("Database opened")

    app = QApplication(sys.argv)
    app.setApplicationName("Renewora")
    app.setQuitOnLastWindowClosed(False)
    load_stylesheet(app)

    scheduler = ReminderScheduler()
    scheduler.start()

    window = MainWindow(scheduler)
    if settings.start_minimized:
        window.hide()
    else:
        window.show()

    logger.info("Main window created")
    return app.exec()


if __name__ == "__main__":
    sys.exit(main())
