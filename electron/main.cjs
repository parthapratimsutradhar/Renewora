const fs = require("node:fs");
const { app, BrowserWindow, Menu, Notification, ipcMain, session } = require("electron");
const { randomUUID } = require("node:crypto");
const path = require("node:path");
const { createReminderScheduler } = require("./reminders.cjs");
const { restoreBackup } = require("./backup.cjs");

app.setName("Renewora");
if (process.env.RENEWORA_TEST_USER_DATA) {
  const testUserData = process.env.RENEWORA_TEST_USER_DATA;
  if (!path.isAbsolute(testUserData)) throw new Error("RENEWORA_TEST_USER_DATA must be absolute");
  fs.mkdirSync(testUserData, { recursive: true });
  app.setPath("userData", testUserData);
}
if (process.platform === "win32") {
  app.setAppUserModelId("com.renewora.app");
  app.commandLine.appendSwitch("wm-window-animations-disabled");
}

let SqliteDatabase;
let database;
let mainWindow;
let splashWindow;

function getSqlite() {
  if (!SqliteDatabase) {
    SqliteDatabase = require("better-sqlite3");
  }
  return SqliteDatabase;
}
const reminderScheduler = createReminderScheduler({
  onReminder: (reminder) => {
    new Notification({
      title: "Renewora reminder",
      body: reminder.body || "A record is due soon.",
      icon: path.join(__dirname, "..", "public", "notification-icon.svg"),
    }).show();
  },
});

function getDatabase() {
  if (!database) {
    const databasePath = path.join(app.getPath("userData"), "renewora.sqlite");
    fs.mkdirSync(path.dirname(databasePath), { recursive: true });
    database = new (getSqlite())(databasePath);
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
    unlinkOrphanedSubscriptionCategories(database);
  }

  return database;
}

function unlinkOrphanedSubscriptionCategories(db) {
  db.prepare(`
    UPDATE subscriptions
    SET category = '', updated_at = ?
    WHERE category <> ''
      AND category NOT IN (SELECT id FROM categories)
      AND category NOT IN (SELECT name FROM categories)
  `).run(new Date().toISOString());
}

function unlinkSubscriptionsFromCategories(db, ids) {
  const now = new Date().toISOString();
  const selectName = db.prepare("SELECT name FROM categories WHERE id = ?");
  const unlink = db.prepare(`
    UPDATE subscriptions
    SET category = '', updated_at = ?
    WHERE category = ? OR category = ?
  `);
  for (const id of ids) {
    if (!id) continue;
    const row = selectName.get(id);
    unlink.run(now, id, row?.name || id);
  }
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
      created_at TEXT NOT NULL,
      updated_at TEXT NOT NULL
    )
  `);
  const columns = database.prepare("PRAGMA table_info(accounts)").all();
  const passwordColumn = columns.find((column) => column.name === "password");
  const createdAtColumn = columns.find((column) => column.name === "created_at");
  if (
    (passwordColumn && passwordColumn.notnull) ||
    (createdAtColumn && createdAtColumn.type.trim().toUpperCase() !== "TEXT")
  ) {
    database.pragma("foreign_keys = OFF");
    database.pragma("legacy_alter_table = ON");
    try {
      database.transaction(() => {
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
      })();
    } finally {
      database.pragma("legacy_alter_table = OFF");
      database.pragma("foreign_keys = ON");
    }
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

function readSubscriptions(db) {
  unlinkOrphanedSubscriptionCategories(db);
  return db.prepare("SELECT * FROM subscriptions ORDER BY renewal_date ASC").all().map(fromRow);
}

function readCategories(db) {
  return db
    .prepare("SELECT * FROM categories ORDER BY name COLLATE NOCASE ASC")
    .all()
    .map(fromCategoryRow);
}

function readAccounts(db) {
  return db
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
}

function registerDatabaseHandlers() {
  ipcMain.handle("subscriptions:get", () => {
    return readSubscriptions(getDatabase());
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
    reminderScheduler.schedule(reminders);
  });

  ipcMain.handle("categories:get", () => {
    return readCategories(getDatabase());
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
    const db = getDatabase();
    const remove = db.transaction((categoryId) => {
      unlinkSubscriptionsFromCategories(db, [categoryId]);
      db.prepare("DELETE FROM categories WHERE id = ?").run(categoryId);
    });
    remove(id);
  });

  ipcMain.handle("categories:bulk-delete", (_event, ids) => {
    if (!Array.isArray(ids) || ids.length === 0) return;
    const db = getDatabase();
    const deleteMany = db.transaction((idList) => {
      unlinkSubscriptionsFromCategories(db, idList);
      const stmt = db.prepare("DELETE FROM categories WHERE id = ?");
      for (const id of idList) {
        stmt.run(id);
      }
    });
    deleteMany(ids);
  });

  ipcMain.handle("accounts:get", () => {
    return readAccounts(getDatabase());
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

  ipcMain.handle("backup:restore", (_event, backup, selection) => {
    const db = getDatabase();
    const importedCounts = restoreBackup(db, backup, selection);
    return {
      accounts: readAccounts(db),
      categories: readCategories(db),
      subscriptions: readSubscriptions(db),
      importedCounts,
    };
  });
}

const isDev = process.argv.includes("--dev");
const gotTheLock = app.requestSingleInstanceLock();

if (!gotTheLock) {
  app.quit();
}

if (gotTheLock) {
  app.on("second-instance", () => {
    const window = mainWindow && !mainWindow.isDestroyed() ? mainWindow : splashWindow;
    if (!window || window.isDestroyed()) return;
    if (window.isMinimized()) window.restore();
    window.show();
    window.focus();
  });
}

function closeSplash() {
  if (splashWindow && !splashWindow.isDestroyed()) {
    splashWindow.close();
  }
  splashWindow = null;
}

function showMainWindow() {
  if (!mainWindow || mainWindow.isDestroyed()) return;
  closeSplash();
  if (!mainWindow.isVisible()) {
    mainWindow.show();
  }
  mainWindow.focus();
}

function createSplash() {
  splashWindow = new BrowserWindow({
    width: 420,
    height: 280,
    frame: false,
    resizable: false,
    movable: true,
    center: true,
    alwaysOnTop: true,
    skipTaskbar: true,
    backgroundColor: "#060a13",
    show: true,
    icon: path.join(__dirname, "..", "public", "renewora.ico"),
    webPreferences: {
      contextIsolation: true,
      nodeIntegration: false,
      sandbox: true,
    },
  });
  splashWindow.setMenuBarVisibility(false);
  splashWindow.loadFile(path.join(__dirname, "splash.html"));
  splashWindow.on("closed", () => {
    splashWindow = null;
  });
}

const createWindow = () => {
  createSplash();
  setImmediate(() => {
    mainWindow = new BrowserWindow({
      width: 1440,
      height: 960,
      minWidth: 960,
      minHeight: 640,
      show: false,
      backgroundColor: "#060a13",
      title: "Renewora",
      icon: path.join(__dirname, "..", "public", "renewora.ico"),
      webPreferences: {
        session: isDev ? session.fromPartition("persist:renewora-dev") : session.defaultSession,
        contextIsolation: true,
        nodeIntegration: false,
        preload: path.join(__dirname, "preload.cjs"),
        backgroundThrottling: false,
      },
    });

    const revealTimeout = setTimeout(showMainWindow, 8000);
    const reveal = () => {
      clearTimeout(revealTimeout);
      showMainWindow();
    };
    mainWindow.once("ready-to-show", reveal);
    mainWindow.webContents.once("did-fail-load", reveal);

    if (isDev) {
      mainWindow.loadURL("http://localhost:1420");
    } else {
      mainWindow.loadFile(path.join(__dirname, "..", "dist", "index.html"));
    }

    mainWindow.on("closed", () => {
      mainWindow = null;
      closeSplash();
    });
  });
};

if (gotTheLock) {
  app.whenReady().then(() => {
    Menu.setApplicationMenu(null);
    createWindow();
    registerDatabaseHandlers();
    app.on("activate", () => {
      if (BrowserWindow.getAllWindows().length === 0) createWindow();
    });
  }).catch((error) => {
    console.error("Failed to start Renewora", error);
    app.quit();
  });
}

app.on("window-all-closed", () => {
  if (process.platform !== "darwin") app.quit();
});

app.on("will-quit", () => {
  reminderScheduler.cancelAll();
  if (database) database.close();
});
