# Renewora

Local desktop application for managing subscriptions, renewals, expiries, and reminders.

**No account. No backend. No cloud. Everything stays on your laptop.**

## Features

- Subscription management with categories and custom fields
- Renewal / expiry / reset / payment event types
- Recurring events (daily, weekly, monthly, yearly, custom)
- Multiple reminders with Windows toast notifications
- Dashboard, calendar, search, and filtering
- Versioned JSON export/import (compatible with future Android app)
- System tray — close window to keep reminders running
- Automatic backups on exit (optional)

## Requirements

- Python 3.12+
- Windows 10/11

## Setup

```bash
cd Renewora
pip install -r requirements.txt
python run.py
```

## Data Location

```
%APPDATA%\Renewora\
├── renewora.db
├── config.json
├── logs\
└── backups\
```

## Development

```bash
# Run tests
pytest

# Database migrations
alembic upgrade head
```

## Build (Windows executable)

```bash
pip install pyinstaller
pyinstaller --name Renewora --windowed --onefile run.py
```

## Backup Format

Exports use `renewora-backup.json` with `format: "renewora"` and `version: 1` for cross-platform compatibility.

## Architecture

```
PySide6 UI → Services → Repositories → SQLAlchemy → SQLite
                              ↓
                    APScheduler → Windows Notifications
```
