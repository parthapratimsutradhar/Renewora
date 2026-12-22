const test = require("node:test");
const assert = require("node:assert/strict");
const { normalizeBackup } = require("../electron/backup.cjs");

const selection = { accounts: true, categories: true, subscriptions: true };

test("creates a versioned backup with every selected data collection", async () => {
  const { createBackup } = await import("../src/utils/backup.js");
  const categories = [{ id: "cat-1", name: "Utilities", customFields: [] }];
  const accounts = [{ id: "account-1", email: "one@example.test" }];
  const subscriptions = [{ id: "sub-1", name: "Electricity" }];
  const backup = createBackup(subscriptions, categories, accounts);

  assert.equal(backup.version, 2);
  assert.ok(Number.isFinite(Date.parse(backup.exportedAt)));
  assert.deepEqual(backup.accounts, accounts);
  assert.deepEqual(backup.categories, categories);
  assert.deepEqual(backup.subscriptions, subscriptions);
});

test("normalizes valid backup data and defaults optional account fields", () => {
  const backup = {
    version: 2,
    accounts: [{ id: "a1", email: " user@example.test " }],
    categories: [{ id: "c1", name: " Utilities ", customFields: [] }],
    subscriptions: [{
      id: "s1",
      name: "Electricity",
      renewalDate: "2027-01-01",
      eventType: "renewal",
      category: "c1",
      accountId: "a1",
      customFields: [],
    }],
  };
  const normalized = normalizeBackup(backup, selection, "2026-12-22T00:00:00.000Z");
  assert.equal(normalized.accounts[0].email, "user@example.test");
  assert.equal(normalized.accounts[0].phone, "");
  assert.equal(normalized.accounts[0].password, null);
  assert.equal(normalized.categories[0].name, "Utilities");
  assert.equal(normalized.subscriptions[0].accountId, "a1");
  assert.equal(normalized.subscriptions[0].createdAt, "2026-12-22T00:00:00.000Z");
});

test("rejects malformed or incomplete backup data before database work", () => {
  assert.throws(() => normalizeBackup("{broken", selection), /Invalid backup format/);
  assert.throws(() => normalizeBackup({ version: 3 }, selection), /Unsupported backup version/);
  assert.throws(() => normalizeBackup({ version: 2 }, selection), /no accounts/);
  assert.throws(() => normalizeBackup({
    version: 2,
    accounts: [],
    categories: [{ id: "c1", name: "Missing fields" }],
    subscriptions: [],
  }, selection), /categories are missing required fields/);
  assert.throws(() => normalizeBackup({
    version: 2,
    accounts: [],
    categories: [],
    subscriptions: [{ id: "s1", name: "Broken", renewalDate: "2027-01-01", eventType: "invalid", category: "", customFields: [] }],
  }, selection), /records are missing required fields/);
});
