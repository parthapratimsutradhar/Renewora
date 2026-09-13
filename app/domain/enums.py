"""Domain enumerations."""

from enum import Enum


class EventType(str, Enum):
    RENEWAL = "RENEWAL"
    EXPIRY = "EXPIRY"
    RESET = "RESET"
    PAYMENT = "PAYMENT"
    CUSTOM = "CUSTOM"


class SubscriptionStatus(str, Enum):
    ACTIVE = "ACTIVE"
    EXPIRED = "EXPIRED"
    CANCELLED = "CANCELLED"


class RecurrenceType(str, Enum):
    ONCE = "ONCE"
    DAILY = "DAILY"
    WEEKLY = "WEEKLY"
    MONTHLY = "MONTHLY"
    YEARLY = "YEARLY"
    CUSTOM_DAYS = "CUSTOM_DAYS"
    CUSTOM_WEEKS = "CUSTOM_WEEKS"
    CUSTOM_MONTHS = "CUSTOM_MONTHS"


class OffsetUnit(str, Enum):
    MINUTES = "MINUTES"
    HOURS = "HOURS"
    DAYS = "DAYS"
    WEEKS = "WEEKS"


class TriggerType(str, Enum):
    BEFORE = "BEFORE"
    AT = "AT"


class FieldType(str, Enum):
    TEXT = "TEXT"
    LONG_TEXT = "LONG_TEXT"
    NUMBER = "NUMBER"
    EMAIL = "EMAIL"
    PHONE = "PHONE"
    URL = "URL"
    DATE = "DATE"
    TIME = "TIME"
    DATETIME = "DATETIME"
    BOOLEAN = "BOOLEAN"
