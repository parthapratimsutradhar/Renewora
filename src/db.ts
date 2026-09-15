import type { BackupPayload, Category, Subscription } from "./types";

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

export function createBackup(subscriptions: Subscription[]): BackupPayload {
  return { version: 1, exportedAt: new Date().toISOString(), subscriptions };
}
