import type { Account, BackupPayload, Category, Subscription } from "./types";
import type { BackupSelection } from "./types";
import { createBackup } from "./utils/backup.js";

export { createBackup };

const getDatabase = () => {
  if (!window.reneworaDatabase) {
    throw new Error("SQLite is available when running the desktop application");
  }
  return window.reneworaDatabase;
};

export function getSubscriptions(): Promise<Subscription[]> {
  return getDatabase().getSubscriptions();
}

export function removeDemoSubscriptions(): Promise<void> {
  return getDatabase().removeDemoSubscriptions();
}

export function saveSubscription(subscription: Subscription): Promise<void> {
  return getDatabase().saveSubscription(subscription);
}

export function deleteSubscription(id: string): Promise<void> {
  return getDatabase().deleteSubscription(id);
}

export async function bulkDeleteSubscriptions(ids: string[]): Promise<void> {
  const db = getDatabase();
  if (typeof db.bulkDeleteSubscriptions === "function") {
    return db.bulkDeleteSubscriptions(ids);
  }
  for (const id of ids) {
    await db.deleteSubscription(id);
  }
}

export function replaceSubscriptions(subscriptions: Subscription[]): Promise<void> {
  return getDatabase().replaceSubscriptions(subscriptions);
}

export function getCategories(): Promise<Category[]> {
  return getDatabase().getCategories();
}

export function saveCategory(category: Category): Promise<Category> {
  return getDatabase().saveCategory(category);
}

export function deleteCategory(id: string): Promise<void> {
  return getDatabase().deleteCategory(id);
}

export async function bulkDeleteCategories(ids: string[]): Promise<void> {
  const db = getDatabase();
  if (typeof db.bulkDeleteCategories === "function") {
    return db.bulkDeleteCategories(ids);
  }
  for (const id of ids) {
    await db.deleteCategory(id);
  }
}

export function getAccounts(): Promise<Account[]> {
  return getDatabase().getAccounts();
}

export function saveAccount(account: Account): Promise<Account> {
  return getDatabase().saveAccount(account);
}

export function deleteAccount(id: string): Promise<void> {
  return getDatabase().deleteAccount(id);
}

export async function bulkDeleteAccounts(ids: string[]): Promise<void> {
  const db = getDatabase();
  if (typeof db.bulkDeleteAccounts === "function") {
    return db.bulkDeleteAccounts(ids);
  }
  for (const id of ids) {
    await db.deleteAccount(id);
  }
}

export function restoreBackup(
  backup: BackupPayload,
  selection: BackupSelection
): ReturnType<NonNullable<Window["reneworaDatabase"]>["restoreBackup"]> {
  return getDatabase().restoreBackup(backup, selection);
}
