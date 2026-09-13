"""APScheduler integration for reminders."""

from __future__ import annotations

import logging
from datetime import datetime, timezone

from apscheduler.schedulers.background import BackgroundScheduler
from apscheduler.triggers.date import DateTrigger

from app.database.connection import session_scope
from app.scheduler.notification_service import NotificationService
from app.services.reminder_service import ReminderService

logger = logging.getLogger("renewora")


class ReminderScheduler:
    def __init__(self) -> None:
        self.scheduler = BackgroundScheduler(timezone="UTC")
        self.notifications = NotificationService()
        self._job_ids: set[str] = set()

    def start(self) -> None:
        if not self.scheduler.running:
            self.scheduler.start()
            logger.info("Scheduler initialized")
        self.reload_all()

    def stop(self) -> None:
        if self.scheduler.running:
            self.scheduler.shutdown(wait=False)
            logger.info("Scheduler stopped")

    def reload_all(self) -> None:
        for job_id in list(self._job_ids):
            try:
                self.scheduler.remove_job(job_id)
            except Exception:
                pass
        self._job_ids.clear()

        with session_scope() as session:
            service = ReminderService(session)
            reminders = service.list_enabled()
            for reminder in reminders:
                service._recalculate_next(reminder)
                if reminder.next_trigger_at:
                    self._schedule_reminder(reminder.id, reminder.next_trigger_at)
            session.commit()

        logger.info("Loaded %d reminder jobs", len(self._job_ids))

    def _schedule_reminder(self, reminder_id: int, trigger_at: datetime) -> None:
        if trigger_at.tzinfo is None:
            trigger_at = trigger_at.replace(tzinfo=timezone.utc)
        now = datetime.now(timezone.utc)
        if trigger_at <= now:
            self._fire_reminder(reminder_id)
            return

        job_id = f"reminder_{reminder_id}"
        self.scheduler.add_job(
            self._fire_reminder,
            trigger=DateTrigger(run_date=trigger_at),
            args=[reminder_id],
            id=job_id,
            replace_existing=True,
        )
        self._job_ids.add(job_id)
        logger.debug("Reminder %d scheduled for %s", reminder_id, trigger_at.isoformat())

    def _fire_reminder(self, reminder_id: int) -> None:
        logger.info("Reminder triggered: %d", reminder_id)
        with session_scope() as session:
            service = ReminderService(session)
            from app.database.repositories.reminder_repository import ReminderRepository

            repo = ReminderRepository(session)
            reminder = repo.get_by_id(reminder_id)
            if not reminder or not reminder.enabled:
                return
            self.notifications.show_reminder(reminder)
            service.mark_triggered(reminder_id)
            reminder = repo.get_by_id(reminder_id)
            if reminder and reminder.next_trigger_at:
                self._schedule_reminder(reminder_id, reminder.next_trigger_at)
