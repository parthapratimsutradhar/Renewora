# Renewora

Renewora is a local-first subscription manager built as a responsive React
Progressive Web App.

## Stack

- React and TypeScript
- Vite
- Tailwind CSS
- IndexedDB for local persistence
- Service worker and Web App Manifest for PWA installation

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

Create a production build with:

```bash
npm run build
```

All application data is stored in the browser's IndexedDB database. Export a
JSON backup before clearing browser data or moving to another device.
