# Renewora

<p align="center">
  <img src="public/logo.svg" alt="Renewora logo" width="96" />
</p>

<p align="center">
  <strong>Keep every renewal and expiry organized in one private, local-first desktop app.</strong>
</p>

<p align="center">
  Track subscriptions, memberships, accounts, and important dates — all stored locally on your device.
</p>

<p align="center">
  <a href="#features">Features</a> ·
  <a href="#installation">Installation</a> ·
  <a href="#development">Development</a> ·
  <a href="#building-the-application">Build</a> ·
  <a href="#security">Security</a>
</p>

---

## Overview

Renewora is a privacy-focused desktop application built with Electron, React, and TypeScript. It helps you organize subscriptions, memberships, accounts, and other date-based records in one place.

With local SQLite storage, customizable categories, reminders, a calendar, and JSON backups, Renewora keeps your information organized without requiring an account or cloud service.

## Screenshots

<p align="center">
  <img src="public/renewora-preview1.png" alt="Renewora overview with tracked records and renewal status" width="900" />
  <br />
  <em>Overview — review records, upcoming dates, and renewal status.</em>
</p>

<p align="center">
  <img src="public/renewora-preview2.png" alt="Renewora calendar showing scheduled renewal and expiry dates" width="900" />
  <br />
  <em>Calendar — see renewal and expiry dates at a glance.</em>
</p>

<p align="center">
  <img src="public/renewora-preview3.png" alt="Renewora record details with account, reminder, and custom fields" width="900" />
  <br />
  <em>Record details — view linked account information, reminders, and custom fields.</em>
</p>

## Features

- **Flexible records** — Add, edit, search, filter, and organize records.
- **Custom organization** — Create categories and define custom fields for the
  information that matters to you.
- **Renewal and expiry tracking** — See date status at a glance and browse
  scheduled events in the calendar.
- **Reminders** — Set a reminder relative to an event or choose a specific
  date and time. Desktop notifications are scheduled by the application.
- **Linked accounts** — Associate records with saved account details.
- **Backup and restore** — Export JSON backups and import validated data with
  ID-based conflict handling.
- **Local-first storage** — Store records in SQLite in Electron's per-user
  application data directory.
- **Cross-platform packaging** — Build targets are configured for Windows,
  macOS, and Linux.

## Technology stack

| Technology | Purpose |
| --- | --- |
| Electron | Desktop application runtime |
| React and TypeScript | User interface |
| Vite | Development server and renderer build |
| better-sqlite3 | Local SQLite persistence |
| Tailwind CSS and PostCSS | Styling and CSS processing |
| electron-builder | Desktop packaging and installers |

## Installation

Download the latest installer for your operating system from the
[Renewora Releases page](https://github.com/parthapratimsutradhar/Renewora/releases/latest)
and follow the installation prompts. Available platforms and packages depend
on the assets included with each release.

To run the application from a local checkout, follow the development
instructions below.

### Requirements

- Node.js 20 or newer
- npm

## Development

Clone the repository, install dependencies, and start the desktop app with Vite
hot reload:

```bash
git clone https://github.com/parthapratimsutradhar/Renewora.git
cd Renewora
npm install
npm run desktop:dev
```

To run the built desktop application instead:

```bash
npm run desktop
```

The `npm run dev` command starts Vite for renderer-only development. SQLite
persistence and desktop notifications are available when the application runs
inside Electron.

The install hook rebuilds the native SQLite dependency for the configured
Electron version. If you need to rebuild it manually:

```bash
npm rebuild better-sqlite3 --runtime=electron --target=32.1.2
```

## Building the application

Create and type-check the renderer production build:

```bash
npm run build
```

Build an installer for the current platform:

```bash
npm run desktop:dist
```

Packaged application artifacts are written to `release/`. The build
configuration targets Windows (NSIS), macOS (DMG), and Linux (AppImage).

Version tags published to GitHub use the automated CI/CD workflow. See
[Releasing Renewora](docs/RELEASING.md) for the manual release procedure,
tag format, asset expectations, and rerun behavior.

## Project structure

```text
Renewora/
├── electron/       # Electron main process and preload bridge
├── public/         # App icons, manifest, and static assets
├── src/            # React UI, components, database bridge, and utilities
├── index.html      # Vite renderer entry point
├── package.json    # Dependencies, scripts, and packaging configuration
└── vite.config.ts  # Vite development and build configuration
```

## Configuration and data

Renewora does not require environment variables, API credentials, or a remote
service. Application data is stored in a SQLite database under Electron's
per-user application data directory. Export a JSON backup before uninstalling,
clearing application data, or moving to another device.

## Security

- Electron runs the renderer with `contextIsolation` enabled and
  `nodeIntegration` disabled.
- The preload script exposes a limited database API to the renderer instead of
  unrestricted Node.js access.
- Records are stored locally; the application does not use a backend or cloud
  storage.

## Troubleshooting

### The desktop window is blank

- For hot-reload development, use `npm run desktop:dev`.
- For the built app, use `npm run desktop`.
- Close an existing Vite or Electron process before starting another
  development session; Vite uses port `1420`.

### SQLite reports a native module or version error

Rebuild the native dependency for the configured Electron version:

```bash
npm rebuild better-sqlite3 --runtime=electron --target=32.1.2
```

### The application does not build

Confirm that Node.js 20 or newer is installed, run `npm install`, and review
the terminal output for the first build error.

## Contributing

Contributions are welcome. For a change, create a focused branch, follow the
existing project conventions, run `npm run build`, and include a clear
description of the change in your pull request.

## License

No license is currently specified in this repository.

## Support

For a bug report or feature request, [open an issue on GitHub](https://github.com/parthapratimsutradhar/Renewora/issues/new).
Include steps to reproduce the issue and any relevant, non-sensitive error
output.
