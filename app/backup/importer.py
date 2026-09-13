"""Import JSON backup into database."""

from __future__ import annotations

import json
from enum import Enum
from pathlib import Path

from sqlalchemy import delete
from sqlalchemy.orm import Session

from app.backup.backup_schema import ReneworaBackup, validate_backup_data
from app.database.models.category import Category
from app.database.models.custom_field import CustomField
from app.database.models.custom_field_value import CustomFieldValue
from app.database.models.reminder import Reminder
from app.database.models.subscription import Subscription


class ImportMode(str, Enum):
    REPLACE = "REPLACE"
    MERGE = "MERGE"


def _clear_all(session: Session) -> None:
    session.execute(delete(Reminder))
    session.execute(delete(CustomFieldValue))
    session.execute(delete(Subscription))
    session.execute(delete(CustomField))
    session.execute(delete(Category))
    session.flush()


def _insert_backup(session: Session, backup: ReneworaBackup) -> None:
    for c in backup.categories:
        session.add(
            Category(
                id=c.id,
                name=c.name,
                icon=c.icon,
                color=c.color,
                sort_order=c.sort_order,
                created_at=c.created_at,
                updated_at=c.updated_at,
            )
        )
    session.flush()

    for f in backup.custom_fields:
        session.add(
            CustomField(
                id=f.id,
                category_id=f.category_id,
                name=f.name,
                field_type=f.field_type,
                required=f.required,
                sort_order=f.sort_order,
                created_at=f.created_at,
                updated_at=f.updated_at,
            )
        )
    session.flush()

    for s in backup.subscriptions:
        session.add(
            Subscription(
                id=s.id,
                category_id=s.category_id,
                name=s.name,
                description=s.description,
                event_type=s.event_type,
                status=s.status,
                event_date=s.event_date,
                event_time=s.event_time,
                timezone=s.timezone,
                recurrence_type=s.recurrence_type,
                recurrence_interval=s.recurrence_interval,
                price=s.price,
                currency=s.currency,
                website=s.website,
                created_at=s.created_at,
                updated_at=s.updated_at,
            )
        )
    session.flush()

    for v in backup.custom_field_values:
        session.add(
            CustomFieldValue(
                id=v.id,
                subscription_id=v.subscription_id,
                field_id=v.field_id,
                value=v.value,
            )
        )
    session.flush()

    for r in backup.reminders:
        session.add(
            Reminder(
                id=r.id,
                subscription_id=r.subscription_id,
                offset_value=r.offset_value,
                offset_unit=r.offset_unit,
                trigger_type=r.trigger_type,
                enabled=r.enabled,
                last_triggered_at=r.last_triggered_at,
                next_trigger_at=r.next_trigger_at,
                created_at=r.created_at,
                updated_at=r.updated_at,
            )
        )
    session.flush()


def _merge_entity(session: Session, model, data, id_field="id"):
    entity_id = getattr(data, id_field)
    existing = session.get(model, entity_id)
    payload = data.model_dump(exclude_unset=False)
    if existing:
        for key, value in payload.items():
            if key != id_field:
                setattr(existing, key, value)
    else:
        session.add(model(**payload))
    session.flush()


def _merge_backup(session: Session, backup: ReneworaBackup) -> None:
    for c in backup.categories:
        _merge_entity(session, Category, c)
    for f in backup.custom_fields:
        _merge_entity(session, CustomField, f)
    for s in backup.subscriptions:
        _merge_entity(session, Subscription, s)
    for v in backup.custom_field_values:
        _merge_entity(session, CustomFieldValue, v)
    for r in backup.reminders:
        _merge_entity(session, Reminder, r)


def _validate_relationships(backup: ReneworaBackup) -> None:
    cat_ids = {c.id for c in backup.categories}
    sub_ids = {s.id for s in backup.subscriptions}
    field_ids = {f.id for f in backup.custom_fields}

    for s in backup.subscriptions:
        if s.category_id not in cat_ids:
            raise ValueError(f"Subscription '{s.name}' references missing category {s.category_id}")
    for f in backup.custom_fields:
        if f.category_id not in cat_ids:
            raise ValueError(f"Custom field '{f.name}' references missing category {f.category_id}")
    for v in backup.custom_field_values:
        if v.subscription_id not in sub_ids:
            raise ValueError(f"Custom field value references missing subscription {v.subscription_id}")
        if v.field_id not in field_ids:
            raise ValueError(f"Custom field value references missing field {v.field_id}")
    for r in backup.reminders:
        if r.subscription_id not in sub_ids:
            raise ValueError(f"Reminder references missing subscription {r.subscription_id}")


def load_backup_file(path: Path) -> ReneworaBackup:
    try:
        raw = json.loads(path.read_text(encoding="utf-8"))
    except (json.JSONDecodeError, OSError) as exc:
        raise ValueError("The backup file is invalid or corrupted.") from exc
    backup = validate_backup_data(raw)
    _validate_relationships(backup)
    return backup


def import_backup(session: Session, backup: ReneworaBackup, mode: ImportMode) -> None:
    _validate_relationships(backup)
    try:
        if mode == ImportMode.REPLACE:
            _clear_all(session)
            _insert_backup(session)
        else:
            _merge_backup(session, backup)
        session.commit()
    except Exception:
        session.rollback()
        raise
