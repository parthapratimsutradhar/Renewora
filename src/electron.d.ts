import type { Account, BackupPayload, BackupSelection, Category, Subscription } from "./types";

interface ReneworaDatabase {
  getSubscriptions: () => Promise<Subscription[]>;
  removeDemoSubscriptions: () => Promise<void>;
  saveSubscription: (subscription: Subscription) => Promise<void>;
  deleteSubscription: (id: string) => Promise<void>;
  bulkDeleteSubscriptions: (ids: string[]) => Promise<void>;
  replaceSubscriptions: (subscriptions: Subscription[]) => Promise<void>;
  scheduleReminders: (reminders: { id: string; timestamp: number; body: string }[]) => Promise<void>;
  getCategories: () => Promise<Category[]>;
  saveCategory: (category: Category) => Promise<Category>;
  deleteCategory: (id: string) => Promise<void>;
  bulkDeleteCategories: (ids: string[]) => Promise<void>;
  getAccounts: () => Promise<Account[]>;
  saveAccount: (account: Account) => Promise<Account>;
  deleteAccount: (id: string) => Promise<void>;
  bulkDeleteAccounts: (ids: string[]) => Promise<void>;
  restoreBackup: (
    backup: BackupPayload,
    selection: BackupSelection
  ) => Promise<{
    accounts: Account[];
    categories: Category[];
    subscriptions: Subscription[];
    importedCounts: { accounts: number; categories: number; subscriptions: number };
  }>;
}

declare global {
  interface Window {
    reneworaDatabase?: ReneworaDatabase;
  }
}

export {};
