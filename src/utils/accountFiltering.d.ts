import type { Account, Category, Subscription } from "../types";

export function getAccountUsage(
  accounts: Account[],
  categories: Category[],
  subscriptions: Subscription[]
): Map<string, string[]>;

export function filterAccounts(
  accounts: Account[],
  categories: Category[],
  subscriptions: Subscription[],
  query: string,
  categoryFilter: string
): Account[];

export function toggleAccountSelection(
  selectedIds: Set<string>,
  accountId: string
): Set<string>;

export function toggleAllAccountSelection(
  selectedIds: Set<string>,
  filteredAccounts: Account[]
): Set<string>;

export function getSelectedFilteredAccountIds(
  filteredAccounts: Account[],
  selectedIds: Set<string>
): string[];
