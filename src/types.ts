export type EventType = "renewal" | "expiry";
export type Filter = "all" | "upcoming" | "overdue";

export interface CustomField {
  id: string;
  label: string;
  value: string;
}

export interface CustomFieldDefinition {
  id: string;
  label: string;
}

export interface Category {
  id: string;
  name: string;
  customFields: CustomFieldDefinition[];
}

export interface Account {
  id: string;
  email: string;
  phone: string;
  password: string | null;
  createdAt: string;
  updatedAt: string;
}

export interface Subscription {
  id: string;
  name: string;
  renewalDate: string;
  eventType: EventType;
  category: string;
  accountId?: string;
  customFields: CustomField[];
  visibleFieldIds?: string[];
  reminder?: SubscriptionReminder;
  createdAt: string;
  updatedAt: string;
}

export type SubscriptionReminder =
  | { mode: "offset"; offsetMinutes: number; offsetMonths?: number }
  | { mode: "specific"; remindAt: string };

export interface BackupPayload {
  version: 1 | 2;
  exportedAt: string;
  subscriptions: Subscription[];
  categories?: Category[];
  accounts?: Account[];
}

export interface BackupSelection {
  subscriptions: boolean;
  categories: boolean;
  accounts: boolean;
}

export const emptySubscription: Omit<Subscription, "id" | "createdAt" | "updatedAt"> = {
  name: "",
  renewalDate: "",
  eventType: "renewal",
  category: "",
  accountId: "",
  customFields: [],
  reminder: undefined,
};
