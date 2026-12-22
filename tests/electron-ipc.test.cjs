const { spawn, spawnSync } = require("node:child_process");
const { once } = require("node:events");
const fs = require("node:fs");
const os = require("node:os");
const path = require("node:path");
const net = require("node:net");
const test = require("node:test");
const assert = require("node:assert/strict");
const WebSocket = require("ws");

const projectRoot = path.resolve(__dirname, "..");
function getElectronExecutable(root, platform) {
  return path.join(
    root,
    "node_modules",
    "electron",
    "dist",
    ...(platform === "darwin"
      ? ["Electron.app", "Contents", "MacOS", "Electron"]
      : [platform === "win32" ? "electron.exe" : "electron"])
  );
}

const electronExecutable = getElectronExecutable(projectRoot, process.platform);
const fixtureRoot = path.join(__dirname, "fixtures");

test("resolves the Electron executable inside the macOS app bundle", () => {
  assert.equal(
    getElectronExecutable("project", "darwin"),
    path.join("project", "node_modules", "electron", "dist", "Electron.app", "Contents", "MacOS", "Electron")
  );
});

class CdpConnection {
  constructor(url) {
    this.socket = new WebSocket(url);
    this.nextId = 0;
    this.pending = new Map();
    this.opened = new Promise((resolve, reject) => {
      this.socket.once("open", resolve);
      this.socket.once("error", reject);
    });
    this.socket.on("message", (raw) => {
      const message = JSON.parse(raw.toString());
      const pending = this.pending.get(message.id);
      if (!pending) return;
      this.pending.delete(message.id);
      if (message.error) pending.reject(new Error(message.error.message));
      else pending.resolve(message.result);
    });
    this.socket.on("close", () => {
      for (const pending of this.pending.values()) {
        pending.reject(new Error("DevTools connection closed"));
      }
      this.pending.clear();
    });
  }

  async send(method, params = {}) {
    await this.opened;
    const id = ++this.nextId;
    return new Promise((resolve, reject) => {
      this.pending.set(id, { resolve, reject });
      this.socket.send(JSON.stringify({ id, method, params }), (error) => {
        if (error) {
          this.pending.delete(id);
          reject(error);
        }
      });
    });
  }

  async evaluate(source) {
    const response = await this.send("Runtime.evaluate", {
      expression: source,
      awaitPromise: true,
      returnByValue: true,
      userGesture: true,
    });
    if (response.exceptionDetails) {
      throw new Error(response.exceptionDetails.exception?.description || response.exceptionDetails.text);
    }
    if (response.result?.subtype === "error") {
      throw new Error(response.result.description);
    }
    return response.result?.value;
  }

  close() {
    this.socket.close();
  }
}

async function reservePort() {
  const server = net.createServer();
  await new Promise((resolve, reject) => {
    server.once("error", reject);
    server.listen(0, "127.0.0.1", resolve);
  });
  const { port } = server.address();
  await new Promise((resolve) => server.close(resolve));
  return port;
}

function runElectronNode(script, env) {
  const result = spawnSync(electronExecutable, [script], {
    cwd: projectRoot,
    env: { ...env, ELECTRON_RUN_AS_NODE: "1" },
    encoding: "utf8",
    timeout: 15000,
  });
  if (result.error) {
    throw new Error(`Could not start Electron Node fixture: ${result.error.message}`);
  }
  if (result.status !== 0) {
    throw new Error(
      `Electron Node fixture failed (status=${result.status}, signal=${result.signal}): ${result.stderr || result.stdout || "no output"}`
    );
  }
  return result.stdout;
}

async function getJson(url) {
  const response = await fetch(url);
  if (!response.ok) throw new Error(`DevTools endpoint returned HTTP ${response.status}`);
  return response.json();
}

async function startApp(appData, { executable = electronExecutable, entry = path.join(fixtureRoot, "isolated-electron-main.cjs") } = {}) {
  const port = await reservePort();
  const appEnvironment = {
    ...process.env,
    APPDATA: appData,
    LOCALAPPDATA: path.join(appData, "Local"),
    RENEWORA_TEST_USER_DATA: path.join(appData, "Renewora"),
    RENEWORA_PROJECT_ROOT: projectRoot,
  };
  delete appEnvironment.ELECTRON_RUN_AS_NODE;
  const electronArgs = [
    // Linux CI kernels may restrict the user namespaces required by Chromium's sandbox.
    ...(process.platform === "linux" ? ["--no-sandbox"] : []),
    `--remote-debugging-port=${port}`,
    ...(entry ? [entry] : []),
  ];
  const child = spawn(
    executable,
    electronArgs,
    {
      cwd: projectRoot,
      env: appEnvironment,
      stdio: ["ignore", "pipe", "pipe"],
    }
  );
  child.output = "";
  child.on("error", (error) => {
    child.output += `${error.stack || error.message}\n`;
  });
  child.stdout.setEncoding("utf8").on("data", (data) => {
    child.output += data;
  });
  child.stderr.setEncoding("utf8").on("data", (data) => {
    child.output += data;
  });
  const baseUrl = `http://127.0.0.1:${port}`;
  let page;
  let browserUrl;
  let lastDevToolsError;
  const deadline = Date.now() + 20000;

  while (Date.now() < deadline) {
    if (child.exitCode !== null) {
      throw new Error(`Electron exited during startup (${child.exitCode}): ${child.output}`);
    }
    try {
      const version = await getJson(`${baseUrl}/json/version`);
      browserUrl = version.webSocketDebuggerUrl;
      const targets = await getJson(`${baseUrl}/json/list`);
      page = targets.find((target) =>
        target.type === "page" &&
        target.url.startsWith("file:") &&
        target.url.includes("dist/index.html")
      );
      if (page) break;
    } catch (error) {
      lastDevToolsError = error instanceof Error ? error.message : String(error);
      await new Promise((resolve) => setTimeout(resolve, 150));
    }
  }
  if (!page || !browserUrl) {
    const timeoutError = new Error([
      child.exitCode !== null || child.signalCode !== null
        ? `Electron exited during startup (code=${child.exitCode}, signal=${child.signalCode})`
        : "Timed out waiting for the isolated Electron renderer",
      lastDevToolsError,
      child.output.trim(),
    ].filter(Boolean).join("\n"));
    if (child.exitCode === null && child.signalCode === null) {
      const exited = once(child, "exit");
      child.kill();
      await Promise.race([
        exited,
        new Promise((resolve) => setTimeout(resolve, 5000)),
      ]);
    }
    throw timeoutError;
  }

  const cdp = new CdpConnection(page.webSocketDebuggerUrl);
  await cdp.send("Runtime.enable");
  const readyDeadline = Date.now() + 15000;
  while (Date.now() < readyDeadline) {
    try {
      const ready = await cdp.evaluate(
        "Boolean(window.reneworaDatabase && document.querySelector('#root')?.children.length)"
      );
      if (ready) return { child, cdp, browserUrl, baseUrl };
    } catch {
      await new Promise((resolve) => setTimeout(resolve, 100));
    }
    await new Promise((resolve) => setTimeout(resolve, 100));
  }
  cdp.close();
  child.kill();
  await once(child, "exit");
  throw new Error("Isolated Electron preload or renderer did not become ready");
}

async function closeApp(app) {
  if (!app) return;
  const exited = app.child.exitCode === null
    ? once(app.child, "exit")
    : Promise.resolve();
  const browser = new CdpConnection(app.browserUrl);
  try {
    await browser.send("Browser.close").catch(() => {});
  } finally {
    browser.close();
    app.cdp.close();
  }
  if (app.child.exitCode === null) {
    await Promise.race([
      exited,
      new Promise((resolve) => setTimeout(() => resolve(null), 5000)),
    ]);
  }
  if (app.child.exitCode === null) {
    app.child.kill();
    await exited;
    throw new Error("The isolated Electron app did not exit after Browser.close");
  }
}

const selectedAll = { accounts: true, categories: true, subscriptions: true };

test("isolated Electron startup, IPC, SQLite migrations, restore, and restart", async (t) => {
  const temporaryRoot = fs.mkdtempSync(path.join(os.tmpdir(), "renewora-release-test-"));
  const appData = path.join(temporaryRoot, "appdata");
  const databasePath = path.join(appData, "Renewora", "renewora.sqlite");
  const childEnvironment = {
    ...process.env,
    APPDATA: appData,
    LOCALAPPDATA: path.join(appData, "Local"),
    RENEWORA_TEST_DB_PATH: databasePath,
  };
  fs.mkdirSync(path.dirname(databasePath), { recursive: true });
  runElectronNode(path.join(fixtureRoot, "seed-legacy-db.cjs"), childEnvironment);
  let app;

  try {
    app = await startApp(appData);
    const evaluate = (body) => app.cdp.evaluate(`(async () => { ${body} })()`);

    await t.test("migrates existing account data and preserves links on startup", async () => {
      const state = await evaluate(`
        return {
          accounts: await window.reneworaDatabase.getAccounts(),
          categories: await window.reneworaDatabase.getCategories(),
          subscriptions: await window.reneworaDatabase.getSubscriptions()
        };
      `);
      assert.equal(state.accounts.find((account) => account.id === "legacy-account").password, "legacy-secret");
      assert.equal(state.categories.find((category) => category.id === "legacy-category").name, "Legacy category");
      const migrated = state.subscriptions.find((subscription) => subscription.id === "legacy-subscription");
      assert.equal(migrated.accountId, "legacy-account");
      assert.equal(migrated.category, "legacy-category");
    });

    await t.test("creates, retrieves, updates, and deletes accounts over preload IPC", async () => {
      const created = await evaluate(`
        return await window.reneworaDatabase.saveAccount({
          id: "ipc-account", email: "before@example.test", phone: "555-0101", password: null
        });
      `);
      assert.equal(created.email, "before@example.test");
      const updated = await evaluate(`
        return await window.reneworaDatabase.saveAccount({
          id: "ipc-account", email: "after@example.test", phone: "555-0102", password: "secret"
        });
      `);
      assert.equal(updated.email, "after@example.test");
      assert.equal((await evaluate(`return await window.reneworaDatabase.getAccounts()`))
        .find((account) => account.id === "ipc-account").phone, "555-0102");
      await assert.rejects(evaluate(`
        await window.reneworaDatabase.saveAccount({ id: "invalid-account", email: " " });
      `), /Email is required/);
      assert.equal((await evaluate(`return await window.reneworaDatabase.getAccounts()`))
        .some((account) => account.id === "invalid-account"), false);
    });

    await t.test("creates, updates, and deletes categories and linked subscriptions", async () => {
      await evaluate(`
        await window.reneworaDatabase.saveCategory({
          id: "ipc-category", name: "IPC category", customFields: [{ id: "field", label: "Plan" }]
        });
        await window.reneworaDatabase.saveSubscription({
          id: "ipc-subscription", name: "Linked record", renewalDate: "2027-01-01",
          eventType: "renewal", category: "ipc-category", accountId: "ipc-account",
          customFields: [], createdAt: "2026-01-01", updatedAt: "2026-01-01"
        });
      `);
      const category = await evaluate(`
        return await window.reneworaDatabase.saveCategory({
          id: "ipc-category", name: "Renamed category", customFields: []
        });
      `);
      assert.equal(category.name, "Renamed category");
      await evaluate(`await window.reneworaDatabase.deleteCategory("ipc-category")`);
      const record = (await evaluate(`return await window.reneworaDatabase.getSubscriptions()`))
        .find((subscription) => subscription.id === "ipc-subscription");
      assert.equal(record.category, "");
      assert.equal(record.accountId, "ipc-account");

      await evaluate(`await window.reneworaDatabase.deleteAccount("ipc-account")`);
      const unlinked = (await evaluate(`return await window.reneworaDatabase.getSubscriptions()`))
        .find((subscription) => subscription.id === "ipc-subscription");
      assert.equal(unlinked.accountId, undefined);
      assert.equal(unlinked.name, "Linked record");
      await evaluate(`await window.reneworaDatabase.deleteSubscription("ipc-subscription")`);
      assert.equal((await evaluate(`return await window.reneworaDatabase.getSubscriptions()`))
        .some((subscription) => subscription.id === "ipc-subscription"), false);
    });

    await t.test("enforces foreign keys and rolls back failed bulk replacement", async () => {
      await assert.rejects(evaluate(`
        await window.reneworaDatabase.saveSubscription({
          id: "bad-link", name: "Bad link", renewalDate: "2027-02-01",
          eventType: "renewal", category: "", accountId: "missing-account",
          customFields: [], createdAt: "2026-01-01", updatedAt: "2026-01-01"
        });
      `));
      await assert.rejects(evaluate(`
        await window.reneworaDatabase.replaceSubscriptions([
          {
            id: "valid-before-failure", name: "Valid", renewalDate: "2027-03-01",
            eventType: "renewal", category: "", customFields: [],
            createdAt: "2026-01-01", updatedAt: "2026-01-01"
          },
          {
            id: "invalid-during-replacement", name: "Invalid", renewalDate: "2027-03-02",
            eventType: "renewal", category: "", accountId: "missing-account", customFields: [],
            createdAt: "2026-01-01", updatedAt: "2026-01-01"
          }
        ]);
      `));
      const subscriptions = await evaluate(`return await window.reneworaDatabase.getSubscriptions()`);
      assert.equal(subscriptions.some((subscription) => subscription.id === "valid-before-failure"), false);
      assert.equal(subscriptions.some((subscription) => subscription.id === "legacy-subscription"), true);
    });

    await t.test("restores a full backup atomically and rejects partial corruption", async () => {
      const backup = {
        version: 2,
        exportedAt: "2026-12-22T00:00:00.000Z",
        accounts: [{ id: "restore-account", email: "restore@example.test", phone: "", password: null }],
        categories: [{ id: "restore-category", name: "Restore category", customFields: [] }],
        subscriptions: [{
          id: "restore-subscription", name: "Restored record", renewalDate: "2027-04-01",
          eventType: "expiry", category: "restore-category", accountId: "restore-account",
          customFields: [], reminder: { mode: "specific", remindAt: "2027-03-30T09:00" },
        }],
      };
      const restored = await evaluate(`
        return await window.reneworaDatabase.restoreBackup(${JSON.stringify(backup)}, ${JSON.stringify(selectedAll)});
      `);
      assert.deepEqual(restored.importedCounts, { accounts: 1, categories: 1, subscriptions: 1 });
      const restoredRecord = restored.subscriptions.find((item) => item.id === "restore-subscription");
      assert.equal(restoredRecord.accountId, "restore-account");
      assert.equal(restoredRecord.category, "restore-category");
      assert.equal(restoredRecord.reminder.mode, "specific");

      const badRestore = {
        accounts: [{ id: "must-rollback", email: "rollback@example.test" }],
        categories: [
          { id: "duplicate-one", name: "Duplicate name", customFields: [] },
          { id: "duplicate-two", name: "Duplicate name", customFields: [] },
        ],
        subscriptions: [],
      };
      await assert.rejects(evaluate(`
        await window.reneworaDatabase.restoreBackup(${JSON.stringify(badRestore)}, ${JSON.stringify(selectedAll)});
      `));
      const accounts = await evaluate(`return await window.reneworaDatabase.getAccounts()`);
      assert.equal(accounts.some((account) => account.id === "must-rollback"), false);
      const records = await evaluate(`return await window.reneworaDatabase.getSubscriptions()`);
      assert.equal(records.some((item) => item.id === "restore-subscription"), true);
    });

    await t.test("renderer scopes Select All and clears selections when filters change", async () => {
      await app.cdp.send("Page.enable");
      await app.cdp.send("Page.reload", { ignoreCache: true });
      const pageDeadline = Date.now() + 10000;
      while (Date.now() < pageDeadline) {
        const loaded = await app.cdp.evaluate(
          "Boolean(document.querySelector('main') && !document.querySelector('.app-boot-overlay'))"
        );
        if (loaded) break;
        await new Promise((resolve) => setTimeout(resolve, 100));
      }
      const state = await evaluate(`
        const delay = () => new Promise(resolve => setTimeout(resolve, 50));
        const categoryFilter = () => [...document.querySelectorAll("button")]
          .find(button => button.getAttribute("aria-label")?.startsWith("Filter accounts by category:"));
        const chooseCategory = async (label) => {
          categoryFilter().click();
          await delay();
          const option = [...document.querySelectorAll('[role="option"]')]
            .find(item => item.textContent.trim() === label);
          if (!option) throw new Error("Missing category option: " + label);
          option.click();
          await delay();
        };
        const navigationButton = [...document.querySelectorAll("button")]
          .find(button => button.textContent.trim() === "Accounts");
        navigationButton.click();
        await delay();
        await chooseCategory("Legacy category");
        const legacyRows = [...document.querySelectorAll(".account-row strong")]
          .map(node => node.textContent);
        document.querySelector('[role="checkbox"][aria-label="Select all accounts"]').click();
        await delay();
        const selectedCountBefore = document.querySelector(".bulk-action-count")?.textContent.trim();
        await chooseCategory("Restore category");
        const selectionCleared = !document.querySelector(".bulk-action-bar");
        const restoreRows = [...document.querySelectorAll(".account-row strong")]
          .map(node => node.textContent);
        const input = document.querySelector('input[aria-label="Search accounts"]');
        const setValue = Object.getOwnPropertyDescriptor(HTMLInputElement.prototype, "value").set;
        setValue.call(input, "legacy");
        input.dispatchEvent(new Event("input", { bubbles: true }));
        await delay();
        const composedRows = document.querySelectorAll(".account-row").length;
        [...document.querySelectorAll("button")]
          .find(button => button.textContent.includes("Clear filters"))
          .click();
        await delay();
        return {
          legacyRows,
          selectedCountBefore,
          selectionCleared,
          restoreRows,
          composedRows,
          clearedRowCount: document.querySelectorAll(".account-row").length,
          selectionAfterClear: Boolean(document.querySelector(".bulk-action-bar"))
        };
      `);
      assert.deepEqual(state.legacyRows, ["legacy@example.test"]);
      assert.match(state.selectedCountBefore, /1 account selected/);
      assert.equal(state.selectionCleared, true);
      assert.deepEqual(state.restoreRows, ["restore@example.test"]);
      assert.equal(state.composedRows, 0);
      assert.equal(state.clearedRowCount, 2);
      assert.equal(state.selectionAfterClear, false);
    });

    await t.test("schedules, cancels, and validates reminders over IPC", async () => {
      await evaluate(`
        await window.reneworaDatabase.scheduleReminders([
          { id: "future-reminder", timestamp: Date.now() + 60000, body: "test" }
        ]);
        await window.reneworaDatabase.scheduleReminders([]);
      `);
      await assert.rejects(evaluate(`
        await window.reneworaDatabase.scheduleReminders([{ id: "invalid", timestamp: NaN }]);
      `), /finite timestamp/);
    });

    await closeApp(app);
    app = undefined;

    const inspected = JSON.parse(runElectronNode(path.join(fixtureRoot, "inspect-db.cjs"), childEnvironment));
    assert.deepEqual(inspected.integrity, [{ integrity_check: "ok" }]);
    assert.deepEqual(inspected.foreignKeys, []);
    assert.equal(
      inspected.accountColumns.find((column) => column.name === "created_at").type,
      "TEXT"
    );
    assert.equal(
      inspected.subscriptions.find((subscription) => subscription.id === "restore-subscription").account_id,
      "restore-account"
    );

    await t.test("reopens the same isolated database and retains restored relationships", async () => {
      app = await startApp(appData);
      const state = await app.cdp.evaluate(`(async () => ({
        accounts: await window.reneworaDatabase.getAccounts(),
        subscriptions: await window.reneworaDatabase.getSubscriptions()
      }))()`);
      assert.equal(state.accounts.some((account) => account.id === "restore-account"), true);
      const persisted = state.subscriptions.find((item) => item.id === "restore-subscription");
      assert.equal(persisted.accountId, "restore-account");
      assert.equal(persisted.reminder.mode, "specific");
    });

    await closeApp(app);
    app = undefined;

    await t.test("creates a fresh application-data directory on first launch", async () => {
      const emptyAppData = path.join(temporaryRoot, "empty-appdata");
      app = await startApp(emptyAppData);
      assert.deepEqual(
        await app.cdp.evaluate("window.reneworaDatabase.getSubscriptions()"),
        []
      );
      assert.equal(
        fs.existsSync(path.join(emptyAppData, "Renewora", "renewora.sqlite")),
        true
      );
    });

    const packagedExecutable = process.env.RENEWORA_PACKAGED_EXECUTABLE;
    if (packagedExecutable) {
      await closeApp(app);
      app = undefined;

      await t.test("runs the packaged Windows application with isolated persistent data", async () => {
        assert.equal(path.isAbsolute(packagedExecutable), true);
        assert.equal(fs.existsSync(packagedExecutable), true);
        const packagedAppData = path.join(temporaryRoot, "packaged-appdata");
        const packagedDatabasePath = path.join(packagedAppData, "Renewora", "renewora.sqlite");
        app = await startApp(packagedAppData, {
          executable: packagedExecutable,
          entry: null,
        });

        await app.cdp.evaluate(`(async () => {
          await window.reneworaDatabase.saveAccount({
            id: "packaged-account", email: "packaged@example.test", phone: "", password: null
          });
          await window.reneworaDatabase.saveCategory({
            id: "packaged-category", name: "Packaged category", customFields: []
          });
          await window.reneworaDatabase.saveSubscription({
            id: "packaged-subscription", name: "Packaged record", renewalDate: "2027-05-01",
            eventType: "renewal", category: "packaged-category", accountId: "packaged-account",
            customFields: [], reminder: { mode: "offset", offsetMinutes: 1440 },
            createdAt: "2026-12-22", updatedAt: "2026-12-22"
          });
        })()`);
        await closeApp(app);
        app = undefined;

        app = await startApp(packagedAppData, {
          executable: packagedExecutable,
          entry: null,
        });
        const persisted = await app.cdp.evaluate(`(async () => ({
          accounts: await window.reneworaDatabase.getAccounts(),
          categories: await window.reneworaDatabase.getCategories(),
          subscriptions: await window.reneworaDatabase.getSubscriptions()
        }))()`);
        assert.equal(persisted.accounts.some((item) => item.id === "packaged-account"), true);
        assert.equal(persisted.categories.some((item) => item.id === "packaged-category"), true);
        const record = persisted.subscriptions.find((item) => item.id === "packaged-subscription");
        assert.equal(record.accountId, "packaged-account");
        assert.equal(record.reminder.offsetMinutes, 1440);

        await closeApp(app);
        app = undefined;
        const inspected = JSON.parse(runElectronNode(
          path.join(fixtureRoot, "inspect-db.cjs"),
          { ...childEnvironment, RENEWORA_TEST_DB_PATH: packagedDatabasePath }
        ));
        assert.deepEqual(inspected.integrity, [{ integrity_check: "ok" }]);
        assert.deepEqual(inspected.foreignKeys, []);
      });
    }
  } finally {
    await closeApp(app).catch(() => {});
    fs.rmSync(temporaryRoot, { recursive: true, force: true });
  }
});
