import type { Account, BackupPayload, Category, Subscription } from "../types";

export function createBackup(
  subscriptions: Subscription[],
  categories: Category[],
  accounts: Account[]
): BackupPayload;
