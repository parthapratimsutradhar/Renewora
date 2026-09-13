from __future__ import annotations

import logging
from pathlib import Path

from PySide6.QtCore import Qt
from PySide6.QtGui import QAction, QCloseEvent, QIcon
from PySide6.QtWidgets import (
    QApplication,
    QFileDialog,
    QHBoxLayout,
    QMainWindow,
    QMessageBox,
    QPushButton,
    QStackedWidget,
    QSystemTrayIcon,
    QVBoxLayout,
    QWidget,
)

from app.backup.importer import ImportMode
from app.database.connection import get_session
from app.scheduler.reminder_scheduler import ReminderScheduler
from app.services import (
    CategoryService,
    CustomFieldService,
    ExportService,
    ImportService,
    ReminderService,
    SearchService,
    SubscriptionService,
)
from app.ui.dialogs.category_dialog import CategoryDialog
from app.ui.dialogs.category_fields_dialog import CategoryFieldsDialog
from app.ui.dialogs.confirmation_dialog import ConfirmationDialog
from app.ui.dialogs.import_dialog import ImportDialog
from app.ui.dialogs.subscription_dialog import SubscriptionDialog
from app.ui.pages.calendar_page import CalendarPage
from app.ui.pages.categories_page import CategoriesPage
from app.ui.pages.dashboard_page import DashboardPage
from app.ui.pages.settings_page import SettingsPage
from app.ui.pages.subscriptions_page import SubscriptionsPage

logger = logging.getLogger("renewora")


class MainWindow(QMainWindow):
    def __init__(self, reminder_scheduler: ReminderScheduler):
        super().__init__()
        self.reminder_scheduler = reminder_scheduler
        self.session = get_session()
        self.subscription_service = SubscriptionService(self.session)
        self.category_service = CategoryService(self.session)
        self.field_service = CustomFieldService(self.session)
        self.reminder_service = ReminderService(self.session)
        self.search_service = SearchService(self.session)
        self.export_service = ExportService(self.session)
        self.import_service = ImportService(self.session)

        self.setWindowTitle("Renewora")
        self.setMinimumSize(960, 640)
        self._really_quit = False

        self._setup_ui()
        self._setup_tray()
        self._setup_menu()
        self.refresh_all()

    def _setup_ui(self):
        central = QWidget()
        self.setCentralWidget(central)
        root = QHBoxLayout(central)
        root.setContentsMargins(0, 0, 0, 0)
        root.setSpacing(0)

        sidebar = QWidget()
        sidebar.setObjectName("sidebar")
        sidebar.setFixedWidth(220)
        sidebar.setStyleSheet("QWidget#sidebar { background: qlineargradient(x1:0, y1:0, x2:1, y2:0, stop:0 #0f172a, stop:1 #111827); border-right: 1px solid rgba(148, 163, 184, 0.15); }")
        sidebar_layout = QVBoxLayout(sidebar)
        sidebar_layout.setContentsMargins(12, 24, 12, 24)
        sidebar_layout.setSpacing(4)

        from PySide6.QtWidgets import QLabel

        logo = QLabel("Renewora")
        logo.setStyleSheet(
            "font-size: 22px; font-weight: 800; color: #a5b4fc; letter-spacing: 0.5px; margin-bottom: 18px;"
        )
        sidebar_layout.addWidget(logo)

        self.nav_buttons: list[QPushButton] = []
        pages = ["Dashboard", "Subscriptions", "Categories", "Calendar", "Settings"]
        for i, name in enumerate(pages):
            btn = QPushButton(name)
            btn.setObjectName("navButton")
            btn.setProperty("class", "secondary")
            btn.setCheckable(True)
            btn.setCursor(Qt.CursorShape.PointingHandCursor)
            btn.clicked.connect(lambda checked, idx=i: self._navigate(idx))
            self.nav_buttons.append(btn)
            sidebar_layout.addWidget(btn)
        sidebar_layout.addStretch()
        root.addWidget(sidebar)

        self.stack = QStackedWidget()
        self.dashboard_page = DashboardPage(self.subscription_service)
        self.subscriptions_page = SubscriptionsPage(self.subscription_service, self.search_service)
        self.categories_page = CategoriesPage(self.category_service, self.field_service)
        self.calendar_page = CalendarPage(self.subscription_service)
        self.settings_page = SettingsPage()

        self.stack.addWidget(self.dashboard_page)
        self.stack.addWidget(self.subscriptions_page)
        self.stack.addWidget(self.categories_page)
        self.stack.addWidget(self.calendar_page)
        self.stack.addWidget(self.settings_page)
        root.addWidget(self.stack, 1)

        self.subscriptions_page.add_btn.clicked.connect(self._add_subscription)
        self.subscriptions_page.edit_requested.connect(self._edit_subscription)
        self.categories_page.add_btn.clicked.connect(self._add_category)
        self.categories_page.edit_requested.connect(self._edit_category)
        self.categories_page.fields_requested.connect(self._manage_category_fields)
        self.settings_page.export_requested.connect(self._export_data)
        self.settings_page.import_requested.connect(self._import_data)

        self._navigate(0)

    def _navigate(self, index: int):
        for i, btn in enumerate(self.nav_buttons):
            btn.setChecked(i == index)
        self.stack.setCurrentIndex(index)
        self.refresh_all()

    def _setup_tray(self):
        self.tray = QSystemTrayIcon(self)
        self.tray.setToolTip("Renewora")
        tray_menu = self.tray.contextMenu()
        if tray_menu is None:
            from PySide6.QtWidgets import QMenu

            tray_menu = QMenu()
        open_action = tray_menu.addAction("Open Renewora")
        open_action.triggered.connect(self._show_window)
        tray_menu.addSeparator()
        exit_action = tray_menu.addAction("Exit")
        exit_action.triggered.connect(self._quit_app)
        self.tray.setContextMenu(tray_menu)
        self.tray.activated.connect(self._tray_activated)
        self.tray.show()

    def _setup_menu(self):
        menubar = self.menuBar()
        file_menu = menubar.addMenu("File")
        export_action = QAction("Export...", self)
        export_action.triggered.connect(self._export_data)
        import_action = QAction("Import...", self)
        import_action.triggered.connect(self._import_data)
        exit_action = QAction("Exit", self)
        exit_action.triggered.connect(self._quit_app)
        file_menu.addAction(export_action)
        file_menu.addAction(import_action)
        file_menu.addSeparator()
        file_menu.addAction(exit_action)

    def _tray_activated(self, reason):
        if reason == QSystemTrayIcon.ActivationReason.DoubleClick:
            self._show_window()

    def _show_window(self):
        self.showNormal()
        self.activateWindow()
        self.raise_()

    def refresh_all(self):
        self.dashboard_page.refresh()
        self.subscriptions_page.refresh()
        self.categories_page.refresh()
        self.calendar_page.refresh()

    def _add_subscription(self):
        dlg = SubscriptionDialog(self.category_service, self.field_service, parent=self)
        if dlg.exec():
            data = dlg.get_data()
            reminders = data.pop("reminders", [])
            custom_fields = data.pop("custom_fields", {})
            try:
                sub = self.subscription_service.create(**data, custom_fields=custom_fields, reminders=reminders)
                self.session.commit()
                self.reminder_scheduler.reload_all()
                self.refresh_all()
            except Exception as exc:
                self.session.rollback()
                QMessageBox.warning(self, "Error", f"Unable to save the subscription.\n{exc}")

    def _edit_subscription(self, sub_id: int):
        sub = self.subscription_service.get(sub_id)
        if not sub:
            return
        dlg = SubscriptionDialog(self.category_service, self.field_service, sub, parent=self)
        if dlg.exec():
            data = dlg.get_data()
            reminders = data.pop("reminders", [])
            custom_fields = data.pop("custom_fields", {})
            try:
                self.subscription_service.update(sub_id, **data, custom_fields=custom_fields)
                existing = {(r.offset_value, r.offset_unit, r.trigger_type) for r in sub.reminders}
                for r in reminders:
                    key = (r["offset_value"], r["offset_unit"], r.get("trigger_type", "BEFORE"))
                    if key not in existing:
                        self.reminder_service.create(sub_id, **r)
                self.reminder_service.recalculate_all()
                self.reminder_scheduler.reload_all()
                self.refresh_all()
            except Exception as exc:
                self.session.rollback()
                QMessageBox.warning(self, "Error", f"Unable to save the subscription.\n{exc}")

    def _add_category(self):
        dlg = CategoryDialog(parent=self)
        if dlg.exec():
            try:
                self.category_service.create(**dlg.get_data())
                self.refresh_all()
            except Exception as exc:
                QMessageBox.warning(self, "Error", str(exc))

    def _edit_category(self, cat_id: int):
        cat = self.category_service.get(cat_id)
        if not cat:
            return
        dlg = CategoryDialog(cat, parent=self)
        if dlg.exec():
            try:
                self.category_service.update(cat_id, **dlg.get_data())
                self.refresh_all()
            except Exception as exc:
                QMessageBox.warning(self, "Error", str(exc))

    def _manage_category_fields(self, cat_id: int):
        category = self.category_service.get(cat_id)
        if not category:
            return
        dialog = CategoryFieldsDialog(category, self.field_service, parent=self)
        dialog.exec()
        self.refresh_all()

    def _export_data(self):
        path, _ = QFileDialog.getSaveFileName(
            self, "Save Renewora Backup", "renewora-backup.json", "JSON (*.json)"
        )
        if not path:
            return
        try:
            self.export_service.export_to_path(Path(path))
            QMessageBox.information(self, "Success", "✓ Backup exported successfully")
        except Exception as exc:
            QMessageBox.warning(self, "Error", f"Export failed.\n{exc}")

    def _import_data(self):
        path, _ = QFileDialog.getOpenFileName(self, "Import Backup", "", "JSON (*.json)")
        if not path:
            return
        try:
            backup = self.import_service.preview(Path(path))
        except ValueError as exc:
            QMessageBox.warning(
                self,
                "Import failed",
                f"The backup file is invalid or corrupted.\nYour existing data has not been changed.\n\n{exc}",
            )
            return

        dlg = ImportDialog(backup, parent=self)
        if not dlg.exec():
            return

        mode = ImportMode.MERGE if dlg.get_mode() == "MERGE" else ImportMode.REPLACE
        try:
            self.import_service.import_from_path(Path(path), mode)
            self.reminder_service.recalculate_all()
            self.reminder_scheduler.reload_all()
            self.refresh_all()
            QMessageBox.information(self, "Success", "Import completed successfully")
        except Exception as exc:
            QMessageBox.warning(
                self,
                "Import failed",
                f"The backup file is invalid or corrupted.\nYour existing data has not been changed.\n\n{exc}",
            )

    def closeEvent(self, event: QCloseEvent):
        if self._really_quit:
            event.accept()
            return
        event.ignore()
        self.hide()
        self.tray.showMessage("Renewora", "Running in the system tray", QSystemTrayIcon.MessageIcon.Information, 2000)

    def _quit_app(self):
        self._really_quit = True
        try:
            self.export_service.auto_backup()
        except Exception:
            pass
        self.reminder_scheduler.stop()
        self.session.close()
        QApplication.quit()
