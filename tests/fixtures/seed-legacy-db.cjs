const fs = require("node:fs");
const path = require("node:path");
const Database = require("better-sqlite3");

const databasePath = process.env.RENEWORA_TEST_DB_PATH;
if (!databasePath || !path.isAbsolute(databasePath)) {
  throw new Error("RENEWORA_TEST_DB_PATH must be an absolute path");
}

fs.mkdirSync(path.dirname(databasePath), { recursive: true });
const db = new Database(databasePath);
db.pragma("foreign_keys = ON");
db.exec(`
  CREATE TABLE accounts (
    id TEXT PRIMARY KEY,
    email TEXT NOT NULL,
    phone TEXT NOT NULL DEFAULT '',
    password TEXT NOT NULL,
    created_at TE
      XT NOT NULL,
    updated_at TEXT NOT NULL
  );
  CREATE TABLE categories (
    id TEXT PRIMARY KEY,
    name TEXT NOT NULL UNIQUE,
    custom_fields TEXT NOT NULL DEFAULT '[]'
  );
  CREATE TABLE subscriptions (
    id TEXT PRIMARY KEY,
    name TEXT NOT NULL,
    renewal_date TEXT NOT NULL,
    event_type TEXT NOT NULL CHECK (event_type IN ('renewal', 'expiry')),
    category TEXT NOT NULL,
    account_id TEXT REFERENCES accounts(id) ON DELETE SET NULL,
    custom_fields TEXT NOT NULL,
    visible_field_ids TEXT NOT NULL DEFAULT '[]',
    reminder TEXT,
    created_at TEXT NOT NULL,
    updated_at TEXT NOT NULL
  );
  INSERT INTO accounts (id, email, password, created_at, updated_at)
  VALUES ('legacy-account', 'legacy@example.test', 'legacy-secret', '2025-01-01', '2025-01-01');
  INSERT INTO categories (id, name, custom_fields)
  VALUES ('legacy-category', 'Legacy category', '[]');
  INSERT INTO subscriptions (
    id, name, renewal_date, event_type, category, account_id,
    custom_fields, created_at, updated_at
  ) VALUES (
    'legacy-subscription', 'Legacy subscription', '2027-01-10',
    'renewal', 'legacy-category', 'legacy-account', '[]', '2025-01-01', '2025-01-01'
  );
`);
db.close();
