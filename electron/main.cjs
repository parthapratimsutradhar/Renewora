const { app, BrowserWindow, Menu, Notification, ipcMain, session } = require("electron");
const Database = require("better-sqlite3");
const { randomUUID } = require("node:crypto");
const path = require("node:path");

app.setName("Renewora");
if (process.platform === "win32") {
  app.setAppUserModelId("com.renewora.app");
}

let database;
const reminderTimers = new Map();
const MAX_TIMER_DELAY = 2147483647;

function getDatabase() {
  if (!database) {
    database = new Database(path.join(app.getPath("userData"), "renewora.sqlite"));
    database.pragma("journal_mode = WAL");
    database.pragma("foreign_keys = ON");
    const columns = database.prepare("PRAGMA table_info(subscriptions)").all().map((column) => column.name);
    if (columns.length && !columns.includes("event_type")) {
      const oldRows = database.prepare("SELECT * FROM subscriptions").all();
      database.exec("ALTER TABLE subscriptions RENAME TO subscriptions_legacy");
      createSubscriptionsTable();
      const insert = database.prepare(`
        INSERT INTO subscriptions (id, name, renewal_date, event_type, category, custom_fields, reminder, created_at, updated_at)
        VALUES (@id, @name, @renewalDate, 'renewal', @category, @customFields, NULL, @createdAt, @updatedAt)
      `);
      for (const row of oldRows) {
        const customFields = [
          ["Username or email", row.username],
          ["Platform / provider", row.platform],
          ["Price", row.price ? `${row.price} ${row.currency}` : ""],
          ["Notes", row.notes],
          ...JSON.parse(row.extra_fields || "[]").map((field) => [field.label, field.value]),
        ].filter((field) => field[1] !== "");
        insert.run({
          id: row.id,
          name: row.name,
          renewalDate: row.renewal_date,
          category: "",
          customFields: JSON.stringify(customFields.map(([label, value]) => ({ id: randomUUID(), label, value: String(value) }))),
          createdAt: row.created_at,
          updatedAt: row.updated_at,
        });
      }
      database.exec("DROP TABLE subscriptions_legacy");
    } else {
      createSubscriptionsTable();
    }
    createAccountsTable();
    const subscriptionColumns = database.prepare("PRAGMA table_info(subscriptions)").all().map((column) => column.name);
    if (!subscriptionColumns.includes("visible_field_ids")) {
      database.exec("ALTER TABLE subscriptions ADD COLUMN visible_field_ids TEXT NOT NULL DEFAULT '[]'");
    }
    if (!subscriptionColumns.includes("account_id")) {
      database.exec("ALTER TABLE subscriptions ADD COLUMN account_id TEXT REFERENCES accounts(id) ON DELETE SET NULL");
    }
    if (!subscriptionColumns.includes("reminder")) {
      database.exec("ALTER TABLE subscriptions ADD COLUMN reminder TEXT");
    }
    repairSubscriptionsAccountReference();
    createCategoriesTable();
    database.exec("CREATE UNIQUE INDEX IF NOT EXISTS subscriptions_account_category ON subscriptions(account_id, category) WHERE account_id IS NOT NULL AND category <> ''");
  }

  return database;
}

function createSubscriptionsTable() {
  database.exec(`
    CREATE TABLE IF NOT EXISTS subscriptions (
      id TEXT PRIMARY KEY,
      name TEXT NOT NULL,
      renewal_date TEXT NOT NULL,
      event_type TEXT NOT NULL CHECK (event_type IN ('renewal', 'expiry')),
      category TEXT NOT NULL,
      custom_fields TEXT NOT NULL,
      visible_field_ids TEXT NOT NULL DEFAULT '[]',
      reminder TEXT,
      created_at TEXT NOT NULL,
      updated_at TEXT NOT NULL
    )
  `);
}

function createCategoriesTable() {
  database.exec(`
    CREATE TABLE IF NOT EXISTS categories (
      id TEXT PRIMARY KEY,
      name TEXT NOT NULL UNIQUE,
      custom_fields TEXT NOT NULL DEFAULT '[]'
    )
  `);
  const columns = database.prepare("PRAGMA table_info(categories)").all().map((column) => column.name);
  if (!columns.includes("custom_fields")) {
    database.exec("ALTER TABLE categories ADD COLUMN custom_fields TEXT NOT NULL DEFAULT '[]'");
  }

}

function createAccountsTable() {
  database.exec(`
    CREATE TABLE IF NOT EXISTS accounts (
      id TEXT PRIMARY KEY,
      email TEXT NOT NULL,
      phone TEXT NOT NULL DEFAULT '',
      password TEXT,
      created_at TE
      XT NOT NULL,
      updated_at TEXT NOT NULL
    )
  `);
  const columns = database.prepare("PRAGMA table_info(accounts)").all();
  const passwordColumn = columns.find((column) => column.name === "password");
  if (passwordColumn && passwordColumn.notnull) {
    database.pragma("legacy_alter_table = ON");
    database.exec(`
      ALTER TABLE accounts RENAME TO accounts_legacy;
      CREATE TABLE accounts (
        id TEXT PRIMARY KEY,
        email TEXT NOT NULL,
        phone TEXT NOT NULL DEFAULT '',
        password TEXT,
        created_at TEXT NOT NULL,
        updated_at TEXT NOT NULL
      );
      INSERT INTO accounts (id, email, phone, password, created_at, updated_at)
      SELECT id, email, phone, password, created_at, updated_at FROM accounts_legacy;
      DROP TABLE accounts_legacy;
    `);
    database.pragma("legacy_alter_table = OFF");
  }
}

function repairSubscriptionsAccountReference() {
  const references = database.prepare("PRAGMA foreign_key_list(subscriptions)").all();
  if (!references.some((reference) => reference.table === "accounts_legacy")) return;

  database.pragma("foreign_keys = OFF");
  try {
    database.exec(`
      ALTER TABLE subscriptions RENAME TO subscriptions_legacy;
      CREATE TABLE subscriptions (
        id TEXT PRIMARY KEY,
        name TEXT NOT NULL,
        renewal_date TEXT NOT NULL,
        event_type TEXT NOT NULL CHECK (event_type IN ('renewal', 'expiry')),
        category TEXT NOT NULL,
        custom_fields TEXT NOT NULL,
        visible_field_ids TEXT NOT NULL DEFAULT '[]',
        account_id TEXT REFERENCES accounts(id) ON DELETE SET NULL,
        reminder TEXT,
        created_at TEXT NOT NULL,
        updated_at TEXT NOT NULL
      );
      INSERT INTO subscriptions (
        id, name, renewal_date, event_type, category, custom_fields,
        visible_field_ids, account_id, reminder, created_at, updated_at
      )
      SELECT
        id, name, renewal_date, event_type, category, custom_fields,
        visible_field_ids, account_id, reminder, created_at, updated_at
      FROM subscriptions_legacy;
      DROP TABLE subscriptions_legacy;
    `);
  } finally {
    database.pragma("foreign_keys = ON");
  }
}

function fromRow(row) {
  return {
    id: row.id,
    name: row.name,
    renewalDate: row.renewal_date,
    eventType: row.event_type,
    category: row.category,
    accountId: row.account_id || undefined,
    customFields: JSON.parse(row.custom_fields),
    visibleFieldIds: JSON.parse(row.visible_field_ids || "[]").length
      ? JSON.parse(row.visible_field_ids)
      : undefined,
    reminder: row.reminder ? JSON.parse(row.reminder) : undefined,
    createdAt: row.created_at,
    updatedAt: row.updated_at,
  };
}

function fromCategoryRow(row) {
  let customFields = [];
  try {
    customFields = JSON.parse(row.custom_fields || "[]");
  } catch {
    customFields = [];
  }
  return { id: row.id, name: row.name, customFields };
}

function registerDatabaseHandlers() {
  ipcMain.handle("subscriptions:get", () => {
    const rows = getDatabase()
      .prepare("SELECT * FROM subscriptions ORDER BY renewal_date ASC")
      .all();
    return rows.map(fromRow);
  });

  ipcMain.handle("subscriptions:remove-demo", () => {
    getDatabase().prepare("DELETE FROM subscriptions WHERE id LIKE 'seed-%'").run();
  });

  ipcMain.handle("subscriptions:save", (_event, subscription) => {
    getDatabase()
      .prepare(`
        INSERT INTO subscriptions (
          id, name, renewal_date, event_type, category, account_id, custom_fields, visible_field_ids, reminder, created_at, updated_at
        ) VALUES (
          @id, @name, @renewalDate, @eventType, @category, @accountId, @customFields, @visibleFieldIds, @reminder, @createdAt, @updatedAt
        )
        ON CONFLICT(id) DO UPDATE SET
          name = excluded.name,
          renewal_date = excluded.renewal_date,
          event_type = excluded.event_type,
          category = excluded.category,
          account_id = excluded.account_id,
          custom_fields = excluded.custom_fields,
          visible_field_ids = excluded.visible_field_ids,
          reminder = excluded.reminder,
          created_at = excluded.created_at,
          updated_at = excluded.updated_at
      `)
      .run({
        ...subscription,
        accountId: subscription.accountId || null,
        customFields: JSON.stringify(subscription.customFields),
        visibleFieldIds: JSON.stringify(
          subscription.visibleFieldIds ?? subscription.customFields.slice(0, 2).map((field) => field.id)
        ),
        reminder: subscription.reminder ? JSON.stringify(subscription.reminder) : null,
      });
  });

  ipcMain.handle("subscriptions:delete", (_event, id) => {
    getDatabase().prepare("DELETE FROM subscriptions WHERE id = ?").run(id);
  });

  ipcMain.handle("subscriptions:bulk-delete", (_event, ids) => {
    if (!Array.isArray(ids) || ids.length === 0) return;
    const db = getDatabase();
    const deleteMany = db.transaction((idList) => {
      const stmt = db.prepare("DELETE FROM subscriptions WHERE id = ?");
      for (const id of idList) {
        stmt.run(id);
      }
    });
    deleteMany(ids);
  });

  ipcMain.handle("subscriptions:replace", (_event, subscriptions) => {
    const db = getDatabase();
    const replace = db.transaction((items) => {
      db.prepare("DELETE FROM subscriptions").run();
      const insert = db.prepare(`
        INSERT INTO subscriptions (
          id, name, renewal_date, event_type, category, account_id, custom_fields, visible_field_ids, reminder, created_at, updated_at
        ) VALUES (
          @id, @name, @renewalDate, @eventType, @category, @accountId, @customFields, @visibleFieldIds, @reminder, @createdAt, @updatedAt
        )
      `);
      for (const subscription of items) {
        insert.run({
          ...subscription,
          accountId: subscription.accountId || null,
          customFields: JSON.stringify(subscription.customFields),
          visibleFieldIds: JSON.stringify(
            subscription.visibleFieldIds ?? subscription.customFields.slice(0, 2).map((field) => field.id)
          ),
          reminder: subscription.reminder ? JSON.stringify(subscription.reminder) : null,
        });

      }
    });
    replace(subscriptions);
  });

  ipcMain.handle("reminders:schedule", (_event, reminders) => {
    for (const timer of reminderTimers.values()) clearTimeout(timer);
    reminderTimers.clear();
    if (!Array.isArray(reminders)) return;
    const scheduleReminder = (reminder) => {
      const delay = reminder.timestamp - Date.now();
      if (delay <= 0) return;
      const timer = setTimeout(() => {
        if (Date.now() < reminder.timestamp) {
          scheduleReminder(reminder);
          return;
        }
        new Notification({
          title: "Renewora reminder",
          body: reminder.body || "A record is due soon.",
          icon: path.join(__dirname, "..", "public", "notification-icon.svg"),
        }).show();
        reminderTimers.delete(reminder.id);
      }, Math.min(delay, MAX_TIMER_DELAY));
      reminderTimers.set(reminder.id, timer);
    };
    for (const reminder of reminders) {
      if (!reminder || typeof reminder.id !== "string" || !Number.isFinite(reminder.timestamp)) continue;
      scheduleReminder(reminder);
    }
  });

  ipcMain.handle("categories:get", () => {
    return getDatabase()
      .prepare("SELECT * FROM categories ORDER BY name COLLATE NOCASE ASC")
      .all()
      .map(fromCategoryRow);
  });

  ipcMain.handle("categories:save", (_event, category) => {
    const savedCategory = {
      id: category.id || randomUUID(),
      name: String(category.name || "").trim(),
      customFields: Array.isArray(category.customFields)
        ? category.customFields
          .map((field) => ({ id: field.id || randomUUID(), label: String(field.label || "").trim() }))
          .filter((field) => field.label)
        : [],
    };
    if (!savedCategory.name) throw new Error("Category name is required");
    getDatabase()
      .prepare(`
        INSERT INTO categories (id, name, custom_fields)
        VALUES (@id, @name, @customFields)
        ON CONFLICT(id) DO UPDATE SET
          name = excluded.name,
          custom_fields = excluded.custom_fields
      `)
      .run({ ...savedCategory, customFields: JSON.stringify(savedCategory.customFields) });
    return savedCategory;
  });

  ipcMain.handle("categories:delete", (_event, id) => {
    getDatabase().prepare("DELETE FROM categories WHERE id = ?").run(id);
  });

  ipcMain.handle("categories:bulk-delete", (_event, ids) => {
    if (!Array.isArray(ids) || ids.length === 0) return;
    const db = getDatabase();
    const deleteMany = db.transaction((idList) => {
      const stmt = db.prepare("DELETE FROM categories WHERE id = ?");
      for (const id of idList) {
        stmt.run(id);
      }
    });
    deleteMany(ids);
  });

  ipcMain.handle("accounts:get", () => {
    return getDatabase()
      .prepare("SELECT * FROM accounts ORDER BY email COLLATE NOCASE ASC")
      .all()
      .map((row) => ({
        id: row.id,
        email: row.email,
        phone: row.phone || "",
        password: row.password ?? null,
        createdAt: row.created_at,
        updatedAt: row.updated_at,
      }));
  });

  ipcMain.handle("accounts:save", (_event, account) => {
    const savedAccount = {
      id: account.id || randomUUID(),
      email: String(account.email || "").trim(),
      phone: String(account.phone || "").trim(),
      password: account.password == null || String(account.password).trim() === ""
        ? null
        : String(account.password),
      createdAt: account.createdAt || new Date().toISOString(),
      updatedAt: new Date().toISOString(),
    };
    if (!savedAccount.email) throw new Error("Email is required");
    getDatabase()
      .prepare(`
        INSERT INTO accounts (id, email, phone, password, created_at, updated_at)
        VALUES (@id, @email, @phone, @password, @createdAt, @updatedAt)
        ON CONFLICT(id) DO UPDATE SET
          email = excluded.email,
          phone = excluded.phone,
          password = excluded.password,
          updated_at = excluded.updated_at
      `)
      .run(savedAccount);
    return savedAccount;
  });

  ipcMain.handle("accounts:delete", (_event, id) => {
    getDatabase().prepare("DELETE FROM accounts WHERE id = ?").run(id);
  });

  ipcMain.handle("accounts:bulk-delete", (_event, ids) => {
    if (!Array.isArray(ids) || ids.length === 0) return;
    const db = getDatabase();
    const deleteMany = db.transaction((idList) => {
      const stmt = db.prepare("DELETE FROM accounts WHERE id = ?");
      for (const id of idList) {
        stmt.run(id);
      }
    });
    deleteMany(ids);
  });
}

const isDev = process.argv.includes("--dev");

const createWindow = () => {
  const window = new BrowserWindow({
    width: 1440,
    height: 960,
    minWidth: 960,
    minHeight: 640,
    backgroundColor: "#f7f9fc",
    title: "Renewora",
    icon: path.join(__dirname, "..", "public", "renewora.ico"),
    webPreferences: {
      session: isDev ? session.fromPartition("persist:renewora-dev") : session.defaultSession,
      contextIsolation: true,
      nodeIntegration: false,
      preload: path.join(__dirname, "preload.cjs"),
    },
  });

  if (isDev) {
    window.loadURL("http://localhost:1420");
  } else {
    window.loadFile(path.join(__dirname, "..", "dist", "index.html"));
  }
};

app.whenReady().then(() => {
  registerDatabaseHandlers();
  Menu.setApplicationMenu(null);
  createWindow();
  app.on("activate", () => {
    if (BrowserWindow.getAllWindows().length === 0) createWindow();
  });
}).catch((error) => {
  console.error("Failed to start Renewora", error);
  app.quit();
});

app.on("window-all-closed", () => {
  if (process.platform !== "darwin") app.quit();
});

app.on("will-quit", () => {
  if (database) database.close();
});
