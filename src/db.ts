import type { BackupPayload, Subscription } from "./types";

const DB_NAME = "renewora-db";
const STORE_NAME = "subscriptions";
const DB_VERSION = 1;

const seed: Subscription[] = [
  {
    id: "seed-netflix",
    name: "Netflix",
    username: "alex@example.com",
    platform: "Netflix",
    renewalDate: "2026-09-18",
    price: 22.99,
    currency: "USD",
    status: "active",
    notes: "Family plan",
    extraFields: [{ id: "seed-device", label: "Plan", value: "Premium" }],
    createdAt: "2026-01-02T08:00:00.000Z",
    updatedAt: "2026-01-02T08:00:00.000Z",
  },
  {
    id: "seed-figma",
    name: "Figma Professional",
    username: "alex@example.com",
    platform: "Figma",
    renewalDate: "2026-09-21",
    price: 15,
    currency: "USD",
    status: "active",
    notes: "Design workspace",
    extraFields: [],
    createdAt: "2026-01-03T08:00:00.000Z",
    updatedAt: "2026-01-03T08:00:00.000Z",
  },
  {
    id: "seed-notion",
    name: "Notion Plus",
    username: "alex@example.com",
    platform: "Notion",
    renewalDate: "2026-09-28",
    price: 10,
    currency: "USD",
    status: "active",
    notes: "",
    extraFields: [],
    createdAt: "2026-01-04T08:00:00.000Z",
    updatedAt: "2026-01-04T08:00:00.000Z",
  },
  {
    id: "seed-spotify",
    name: "Spotify",
    username: "alex@example.com",
    platform: "Spotify",
    renewalDate: "2026-10-02",
    price: 11.99,
    currency: "USD",
    status: "active",
    notes: "Duo plan",
    extraFields: [],
    createdAt: "2026-01-05T08:00:00.000Z",
    updatedAt: "2026-01-05T08:00:00.000Z",
  },
  {
    id: "seed-adobe",
    name: "Adobe Creative Cloud",
    username: "studio@example.com",
    platform: "Adobe",
    renewalDate: "2026-10-15",
    price: 59.99,
    currency: "USD",
    status: "paused",
    notes: "Paused until next project",
    extraFields: [{ id: "seed-seat", label: "Seats", value: "1" }],
    createdAt: "2026-01-06T08:00:00.000Z",
    updatedAt: "2026-01-06T08:00:00.000Z",
  },
];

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

export async function seedDatabase(): Promise<Subscription[]> {
  const current = await getSubscriptions();
  if (current.length === 0) await writeSubscriptions(seed);
  return current.length === 0 ? seed : current;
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
