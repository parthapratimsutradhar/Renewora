const { app, BrowserWindow, Menu, ipcMain } = require("electron");
const Database = require("better-sqlite3");
const { randomUUID } = require("node:crypto");
const path = require("node:path");

let database;

function getDatabase() {
  if (!database) {
    database = new Database(path.join(app.getPath("userData"), "renewora.sqlite"));
    database.pragma("journal_mode = WAL");
    const columns = database.prepare("PRAGMA table_info(subscriptions)").all().map((column) => column.name);
    if (columns.length && !columns.includes("event_type")) {
      const oldRows = database.prepare("SELECT * FROM subscriptions").all();
      database.exec("ALTER TABLE subscriptions RENAME TO subscriptions_legacy");
      createSubscriptionsTable();
      const insert = database.prepare(`
        INSERT INTO subscriptions (id, name, renewal_date, event_type, category, custom_fields, created_at, updated_at)
        VALUES (@id, @name, @renewalDate, 'renewal', @category, @customFields, @createdAt, @updatedAt)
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
    const subscriptionColumns = database.prepare("PRAGMA table_info(subscriptions)").all().map((column) => column.name);
    if (!subscriptionColumns.includes("visible_field_ids")) {
      database.exec("ALTER TABLE subscriptions ADD COLUMN visible_field_ids TEXT NOT NULL DEFAULT '[]'");
    }
    createCategoriesTable();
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

function fromRow(row) {
  return {
    id: row.id,
    name: row.name,
    renewalDate: row.renewal_date,
    eventType: row.event_type,
    category: row.category,
    customFields: JSON.parse(row.custom_fields),
    visibleFieldIds: JSON.parse(row.visible_field_ids || "[]").length
      ? JSON.parse(row.visible_field_ids)
      : undefined,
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
          id, name, renewal_date, event_type, category, custom_fields, visible_field_ids, created_at, updated_at
        ) VALUES (
          @id, @name, @renewalDate, @eventType, @category, @customFields, @visibleFieldIds, @createdAt, @updatedAt
        )
        ON CONFLICT(id) DO UPDATE SET
          name = excluded.name,
          renewal_date = excluded.renewal_date,
          event_type = excluded.event_type,
          category = excluded.category,
          custom_fields = excluded.custom_fields,
          visible_field_ids = excluded.visible_field_ids,
          created_at = excluded.created_at,
          updated_at = excluded.updated_at
      `)
      .run({
        ...subscription,
        customFields: JSON.stringify(subscription.customFields),
        visibleFieldIds: JSON.stringify(
          subscription.visibleFieldIds ?? subscription.customFields.slice(0, 2).map((field) => field.id)
        ),
      });
  });

  ipcMain.handle("subscriptions:delete", (_event, id) => {
    getDatabase().prepare("DELETE FROM subscriptions WHERE id = ?").run(id);
  });

  ipcMain.handle("subscriptions:replace", (_event, subscriptions) => {
    const db = getDatabase();
    const replace = db.transaction((items) => {
      db.prepare("DELETE FROM subscriptions").run();
      const insert = db.prepare(`
        INSERT INTO subscriptions (
          id, name, renewal_date, event_type, category, custom_fields, visible_field_ids, created_at, updated_at
        ) VALUES (
          @id, @name, @renewalDate, @eventType, @category, @customFields, @visibleFieldIds, @createdAt, @updatedAt
        )
      `);
      for (const subscription of items) {
        insert.run({
          ...subscription,
          customFields: JSON.stringify(subscription.customFields),
          visibleFieldIds: JSON.stringify(
            subscription.visibleFieldIds ?? subscription.customFields.slice(0, 2).map((field) => field.id)
          ),
        });
      }
    });
    replace(subscriptions);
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
}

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
      contextIsolation: true,
      nodeIntegration: false,
      preload: path.join(__dirname, "preload.cjs"),
    },
  });

  window.loadFile(path.join(__dirname, "..", "dist", "index.html"));
};

app.whenReady().then(() => {
  registerDatabaseHandlers();
  Menu.setApplicationMenu(null);
  createWindow();
  app.on("activate", () => {
    if (BrowserWindow.getAllWindows().length === 0) createWindow();
  });
});

app.on("window-all-closed", () => {
  if (process.platform !== "darwin") app.quit();
});

app.on("will-quit", () => {
  if (database) database.close();
});
