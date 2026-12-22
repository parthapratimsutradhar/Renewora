import { resolveCategoryName } from "./categoryName.js";

export function getAccountUsage(accounts, categories, subscriptions) {
  return new Map(
    accounts.map((account) => [
      account.id,
      [...new Set(
        subscriptions
          .filter((record) => record.accountId === account.id)
          .map((record) => resolveCategoryName(categories, record.category))
          .filter(Boolean)
      )],
    ])
  );
}

export function filterAccounts(accounts, categories, subscriptions, query, categoryFilter) {
  const usage = getAccountUsage(accounts, categories, subscriptions);
  const selectedCategory = categories.find((category) => category.id === categoryFilter);
  const normalizedQuery = query.trim().toLowerCase();

  return accounts.filter((account) => {
    const matchesQuery =
      !normalizedQuery ||
      [account.email, account.phone ?? ""]
        .join(" ")
        .toLowerCase()
        .includes(normalizedQuery);
    const usedCategories = usage.get(account.id) ?? [];
    const matchesCategory =
      categoryFilter === "all" ||
      (selectedCategory
        ? usedCategories.includes(selectedCategory.name)
        : usedCategories.includes(categoryFilter));
    return matchesQuery && matchesCategory;
  });
}

export function toggleAccountSelection(selectedIds, accountId) {
  const next = new Set(selectedIds);
  if (next.has(accountId)) next.delete(accountId);
  else next.add(accountId);
  return next;
}

export function toggleAllAccountSelection(selectedIds, filteredAccounts) {
  if (filteredAccounts.length && filteredAccounts.every((account) => selectedIds.has(account.id))) {
    return new Set();
  }
  return new Set(filteredAccounts.map((account) => account.id));
}

export function getSelectedFilteredAccountIds(filteredAccounts, selectedIds) {
  return filteredAccounts
    .filter((account) => selectedIds.has(account.id))
    .map((account) => account.id);
}
