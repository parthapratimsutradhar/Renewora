import type { Subscription } from "./types";

interface ReneworaDatabase {
  getSubscriptions: () => Promise<Subscription[]>;
  removeDemoSubscriptions: () => Promise<void>;
  saveSubscription: (subscription: Subscription) => Promise<void>;
  deleteSubscription: (id: string) => Promise<void>;
  replaceSubscriptions: (subscriptions: Subscription[]) => Promise<void>;
}

declare global {
  interface Window {
    reneworaDatabase?: ReneworaDatabase;
  }
}

export {};
