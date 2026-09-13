const { app, BrowserWindow, Menu, ipcMain } = require("electron");
const Database = require("better-sqlite3");
const path = require("node:path");

let database;

function getDatabase() {
  if (!database) {
    database = new Database(path.join(app.getPath("userData"), "renewora.sqlite"));
    database.pragma("journal_mode = WAL");
    database.exec(`
      CREATE TABLE IF NOT EXISTS subscriptions (
        id TEXT PRIMARY KEY,
        name TEXT NOT NULL,
        username TEXT NOT NULL,
        platform TEXT NOT NULL,
        renewal_date TEXT NOT NULL,
        price REAL NOT NULL,
        currency TEXT NOT NULL,
        status TEXT NOT NULL CHECK (status IN ('active', 'paused')),
        notes TEXT NOT NULL,
        extra_fields TEXT NOT NULL,
        created_at TEXT NOT NULL,
        updated_at TEXT NOT NULL
      )
    `);
  }
  return database;
}

function fromRow(row) {
  return {
    id: row.id,
    name: row.name,
    username: row.username,
    platform: row.platform,
    renewalDate: row.renewal_date,
    price: row.price,
    currency: row.currency,
    status: row.status,
    notes: row.notes,
    extraFields: JSON.parse(row.extra_fields),
    createdAt: row.created_at,
    updatedAt: row.updated_at,
  };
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
          id, name, username, platform, renewal_date, price, currency,
          status, notes, extra_fields, created_at, updated_at
        ) VALUES (
          @id, @name, @username, @platform, @renewalDate, @price, @currency,
          @status, @notes, @extraFields, @createdAt, @updatedAt
        )
        ON CONFLICT(id) DO UPDATE SET
          name = excluded.name,
          username = excluded.username,
          platform = excluded.platform,
          renewal_date = excluded.renewal_date,
          price = excluded.price,
          currency = excluded.currency,
          status = excluded.status,
          notes = excluded.notes,
          extra_fields = excluded.extra_fields,
          created_at = excluded.created_at,
          updated_at = excluded.updated_at
      `)
      .run({ ...subscription, extraFields: JSON.stringify(subscription.extraFields) });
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
          id, name, username, platform, renewal_date, price, currency,
          status, notes, extra_fields, created_at, updated_at
        ) VALUES (
          @id, @name, @username, @platform, @renewalDate, @price, @currency,
          @status, @notes, @extraFields, @createdAt, @updatedAt
        )
      `);
      for (const subscription of items) {
        insert.run({ ...subscription, extraFields: JSON.stringify(subscription.extraFields) });
      }
    });
    replace(subscriptions);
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
    icon: path.join(__dirname, "..", "public", "icon.svg"),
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
