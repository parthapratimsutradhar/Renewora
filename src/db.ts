import type { BackupPayload, Subscription } from "./types";

const DB_NAME = "renewora-db";
const STORE_NAME = "subscriptions";
const DB_VERSION = 1;

function openDb(): Promise<IDBDatabase> {
  return new Promise((resolve, reject) => {
    const request = indexedDB.open(DB_NAME, DB_VERSION);
    request.onerror = () => reject(request.error ?? new Error("Could not open local database"));
    request.onupgradeneeded = () => {
      request.result.createObjectStore(STORE_NAME, { keyPath: "id" });
    };
    request.onsuccess = () => resolve(request.result);
  });
}

export async function getSubscriptions(): Promise<Subscription[]> {
  const db = await openDb();
  return new Promise((resolve, reject) => {
    const request = db.transaction(STORE_NAME, "readonly").objectStore(STORE_NAME).getAll();
    request.onerror = () => reject(request.error ?? new Error("Could not read subscriptions"));
    request.onsuccess = () =>
      resolve((request.result as Subscription[]).sort((a, b) => a.renewalDate.localeCompare(b.renewalDate)));
  });
}

async function writeSubscriptions(subscriptions: Subscription[]): Promise<void> {
  const db = await openDb();
  return new Promise((resolve, reject) => {
    const transaction = db.transaction(STORE_NAME, "readwrite");
    const store = transaction.objectStore(STORE_NAME);
    subscriptions.forEach((subscription) => store.put(subscription));
    transaction.onerror = () => reject(transaction.error ?? new Error("Could not save subscriptions"));
    transaction.oncomplete = () => resolve();
  });
}

export async function removeDemoSubscriptions(): Promise<void> {
  const db = await openDb();
  return new Promise((resolve, reject) => {
    const transaction = db.transaction(STORE_NAME, "readwrite");
    const store = transaction.objectStore(STORE_NAME);
    const request = store.getAllKeys();
    request.onerror = () => reject(request.error ?? new Error("Could not inspect local data"));
    request.onsuccess = () => {
      (request.result as string[])
        .filter((id) => id.startsWith("seed-"))
        .forEach((id) => store.delete(id));
    };
    transaction.onerror = () => reject(transaction.error ?? new Error("Could not remove demo data"));
    transaction.oncomplete = () => resolve();
  });
}

export async function saveSubscription(subscription: Subscription): Promise<void> {
  await writeSubscriptions([subscription]);
}

export async function deleteSubscription(id: string): Promise<void> {
  const db = await openDb();
  return new Promise((resolve, reject) => {
    const transaction = db.transaction(STORE_NAME, "readwrite");
    transaction.objectStore(STORE_NAME).delete(id);
    transaction.onerror = () => reject(transaction.error ?? new Error("Could not delete subscription"));
    transaction.oncomplete = () => resolve();
  });
}

export async function replaceSubscriptions(subscriptions: Subscription[]): Promise<void> {
  const db = await openDb();
  return new Promise((resolve, reject) => {
    const transaction = db.transaction(STORE_NAME, "readwrite");
    const store = transaction.objectStore(STORE_NAME);
    store.clear();
    subscriptions.forEach((subscription) => store.put(subscription));
    transaction.onerror = () => reject(transaction.error ?? new Error("Could not restore backup"));
    transaction.oncomplete = () => resolve();
  });
}

export function createBackup(subscriptions: Subscription[]): BackupPayload {
  return { version: 1, exportedAt: new Date().toISOString(), subscriptions };
}
