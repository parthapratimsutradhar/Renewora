"""Pydantic schemas for backup format."""

from __future__ import annotations

from datetime import date, datetime, time
from typing import Any

from pydantic import BaseModel, Field


BACKUP_FORMAT = "renewora"
BACKUP_VERSION = 1


class CategoryBackup(BaseModel):
    id: int
    name: str
    icon: str = "📁"
    color: str = "#6366f1"
    sort_order: int = 0
    created_at: datetime | None = None
    updated_at: datetime | None = None


class CustomFieldBackup(BaseModel):
    id: int
    category_id: int
    name: str
    field_type: str = "TEXT"
    required: bool = False
    sort_order: int = 0
    created_at: datetime | None = None
    updated_at: datetime | None = None


class CustomFieldValueBackup(BaseModel):
    id: int
    subscription_id: int
    field_id: int
    value: str | None = None


class ReminderBackup(BaseModel):
    id: int
    subscription_id: int
    offset_value: int = 1
    offset_unit: str = "DAYS"
    trigger_type: str = "BEFORE"
    enabled: bool = True
    last_triggered_at: datetime | None = None
    next_trigger_at: datetime | None = None
    created_at: datetime | None = None
    updated_at: datetime | None = None


class SubscriptionBackup(BaseModel):
    id: int
    category_id: int
    name: str
    description: str | None = None
    event_type: str = "RENEWAL"
    status: str = "ACTIVE"
    event_date: date
    event_time: time | None = None
    timezone: str = "Asia/Kolkata"
    recurrence_type: str = "MONTHLY"
    recurrence_interval: int = 1
    price: float | None = None
    currency: str = "INR"
    website: str | None = None
    created_at: datetime | None = None
    updated_at: datetime | None = None


class ReneworaBackup(BaseModel):
    format: str = Field(default=BACKUP_FORMAT)
    version: int = Field(default=BACKUP_VERSION)
    exported_at: datetime
    categories: list[CategoryBackup] = Field(default_factory=list)
    subscriptions: list[SubscriptionBackup] = Field(default_factory=list)
    custom_fields: list[CustomFieldBackup] = Field(default_factory=list)
    custom_field_values: list[CustomFieldValueBackup] = Field(default_factory=list)
    reminders: list[ReminderBackup] = Field(default_factory=list)


def validate_backup_data(data: dict[str, Any]) -> ReneworaBackup:
    if data.get("format") != BACKUP_FORMAT:
        raise ValueError("Invalid backup format. Expected 'renewora'.")
    version = data.get("version")
    if version != BACKUP_VERSION:
        raise ValueError(f"Unsupported backup version: {version}")
    return ReneworaBackup.model_validate(data)
