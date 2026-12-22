const Database = require("better-sqlite3");

const db = new Database(process.env.RENEWORA_TEST_DB_PATH, { readonly: true });
const result = {
  integrity: db.pragma("integrity_check"),
  foreignKeys: db.pragma("foreign_key_check"),
  accountColumns: db.prepare("PRAGMA table_info(accounts)").all(),
  accounts: db.prepare("SELECT * FROM accounts ORDER BY id").all(),
  categories: db.prepare("SELECT * FROM categories ORDER BY id").all(),
  subscriptions: db.prepare("SELECT * FROM subscriptions ORDER BY id").all(),
};
db.close();
process.stdout.write(JSON.stringify(result));
