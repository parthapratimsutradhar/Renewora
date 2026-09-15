import type { Category, Subscription } from "./types";

interface ReneworaDatabase {
  getSubscriptions: () => Promise<Subscription[]>;
  removeDemoSubscriptions: () => Promise<void>;
  saveSubscription: (subscription: Subscription) => Promise<void>;
  deleteSubscription: (id: string) => Promise<void>;
  replaceSubscriptions: (subscriptions: Subscription[]) => Promise<void>;
  getCategories: () => Promise<Category[]>;
  saveCategory: (category: Category) => Promise<Category>;
  deleteCategory: (id: string) => Promise<void>;
}

declare global {
  interface Window {
    reneworaDatabase?: ReneworaDatabase;
  }
}

export {};
