# Renewora

Renewora is a local-first desktop subscription manager built with React and
Electron. The same UI can still be run in a browser during development.

## Stack

- React and TypeScript
- Vite
- Tailwind CSS
- IndexedDB for local persistence
- Electron desktop shell with native installers for Windows, macOS, and Linux

## Features

- Add, edit, delete, search, and filter subscriptions
- Renewal and expiry status indicators
- Username/email, platform, price, currency, notes, and custom fields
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

Run the desktop application locally with:

```bash
npm run desktop
```

Create a production build with:

```bash
npm run build
```

Create a native installer for the current platform with:

```bash
npm run desktop:dist
```

Application data is stored in the desktop renderer's local IndexedDB database.
Export a JSON backup before uninstalling, clearing application data, or moving
to another device.
