export type SubscriptionStatus = "active" | "paused";
export type Filter = "all" | "upcoming" | "overdue" | "paused";

export interface ExtraField {
  id: string;
  label: string;
  value: string;
}

export interface Subscription {
  id: string;
  name: string;
  username: string;
  platform: string;
  renewalDate: string;
  price: number;
  currency: string;
  status: SubscriptionStatus;
  notes: string;
  extraFields: ExtraField[];
  createdAt: string;
  updatedAt: string;
}

export interface BackupPayload {
  version: 1;
  exportedAt: string;
  subscriptions: Subscription[];
}

export const emptySubscription: Omit<Subscription, "id" | "createdAt" | "updatedAt"> = {
  name: "",
  username: "",
  platform: "",
  renewalDate: "",
  price: 0,
  currency: "USD",
  status: "active",
  notes: "",
  extraFields: [],
};
