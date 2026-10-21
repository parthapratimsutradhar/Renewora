# Renewora

Renewora is a local-first desktop subscription manager built with React and
Electron. The same UI can still be run in a browser during development.

## Stack

- React and TypeScript
- Vite
- Tailwind CSS
- SQLite for local persistence
- Electron desktop shell with native installers for Windows, macOS, and Linux

## Features

- Add, edit, delete, search, and filter records
- User-defined categories and custom fields
- Renewal and expiry status indicators
- Dedicated calendar view for renewal and expiry dates
- JSON backup export and validated import
- ID-based import conflict handling
- Responsive desktop and mobile UI
- No backend, account, or cloud storage

## Development

Requirements: Node.js 20 or newer.

```bash
npm install
npm run dev
```

The install hook rebuilds native SQLite dependencies for the configured
Electron version. If dependencies were installed before switching to SQLite,
run `npm rebuild better-sqlite3 --runtime=electron --target=32.1.2` once.

Run the desktop application locally with:

```bash
npm run desktop
```

For desktop development with Vite hot reload, run:

```bash
npm run desktop:dev
```

Create a production build with:

```bash
npm run build
```

Create a native installer for the current platform with:

```bash
npm run desktop:dist
```

Application data is stored in a SQLite database in Electron's per-user
application data directory. Export a JSON backup before uninstalling, clearing
application data, or moving to another device. The browser-only Vite preview
does not provide SQLite persistence; use the desktop command for data storage.
