"""Export database to JSON backup."""

from __future__ import annotations

import json
from datetime import datetime, timezone
from pathlib import Path

from sqlalchemy import select
from sqlalchemy.orm import Session

from app.backup.backup_schema import (
    BACKUP_FORMAT,
    BACKUP_VERSION,
    CategoryBackup,
    CustomFieldBackup,
    CustomFieldValueBackup,
    ReminderBackup,
    ReneworaBackup,
    SubscriptionBackup,
)
from app.database.models.category import Category
from app.database.models.custom_field import CustomField
from app.database.models.custom_field_value import CustomFieldValue
from app.database.models.reminder import Reminder
from app.database.models.subscription import Subscription


def _serialize(obj) -> dict:
    return obj.model_dump(mode="json")


def export_to_backup(session: Session) -> ReneworaBackup:
    categories = list(session.scalars(select(Category)).all())
    subscriptions = list(session.scalars(select(Subscription)).all())
    custom_fields = list(session.scalars(select(CustomField)).all())
    custom_field_values = list(session.scalars(select(CustomFieldValue)).all())
    reminders = list(session.scalars(select(Reminder)).all())

    return ReneworaBackup(
        format=BACKUP_FORMAT,
        version=BACKUP_VERSION,
        exported_at=datetime.now(timezone.utc),
        categories=[CategoryBackup.model_validate(c, from_attributes=True) for c in categories],
        subscriptions=[
            SubscriptionBackup.model_validate(s, from_attributes=True) for s in subscriptions
        ],
        custom_fields=[
            CustomFieldBackup.model_validate(f, from_attributes=True) for f in custom_fields
        ],
        custom_field_values=[
            CustomFieldValueBackup.model_validate(v, from_attributes=True)
            for v in custom_field_values
        ],
        reminders=[ReminderBackup.model_validate(r, from_attributes=True) for r in reminders],
    )


def export_to_file(session: Session, path: Path) -> ReneworaBackup:
    backup = export_to_backup(session)
    path.parent.mkdir(parents=True, exist_ok=True)
    path.write_text(
        json.dumps(backup.model_dump(mode="json"), indent=2, default=str),
        encoding="utf-8",
    )
    return backup
