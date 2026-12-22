const test = require("node:test");
const assert = require("node:assert/strict");

let filtering;
test.before(async () => {
  filtering = await import("../src/utils/accountFiltering.js");
});

const accounts = [
  { id: "a", email: "alpha@example.test", phone: "555-0101" },
  { id: "b", email: "beta@example.test", phone: "555-0102" },
  { id: "unused", email: "unused@example.test", phone: "" },
];
const categories = [
  { id: "cat-a", name: "Alpha", customFields: [] },
  { id: "cat-b", name: "Beta", customFields: [] },
];
const subscriptions = [
  { id: "s-a", accountId: "a", category: "cat-a" },
  { id: "s-b", accountId: "b", category: "cat-b" },
  { id: "s-a2", accountId: "a", category: "Alpha" },
];

test("category filter excludes nonmatching and unused accounts", () => {
  assert.deepEqual(
    filtering.filterAccounts(accounts, categories, subscriptions, "", "cat-a").map((account) => account.id),
    ["a"]
  );
});

test("search and category filters compose across email and phone", () => {
  assert.deepEqual(
    filtering.filterAccounts(accounts, categories, subscriptions, "555-0102", "cat-a"),
    []
  );
  assert.deepEqual(
    filtering.filterAccounts(accounts, categories, subscriptions, "555-0102", "cat-b").map((account) => account.id),
    ["b"]
  );
});

test("clearing membership filters restores all accounts", () => {
  assert.deepEqual(
    filtering.filterAccounts(accounts, categories, subscriptions, "", "all").map((account) => account.id),
    ["a", "b", "unused"]
  );
});

test("Select All and bulk actions stay within filtered accounts", () => {
  const filtered = filtering.filterAccounts(accounts, categories, subscriptions, "", "cat-a");
  const selected = filtering.toggleAllAccountSelection(new Set(["b"]), filtered);
  assert.deepEqual([...selected], ["a"]);
  assert.deepEqual(
    filtering.getSelectedFilteredAccountIds(filtered, new Set(["a", "b"])),
    ["a"]
  );
});
