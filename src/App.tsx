import { useEffect, useMemo, useState } from "react";
import React from "react";
import {
  bulkDeleteAccounts,
  bulkDeleteCategories,
  bulkDeleteSubscriptions,
  createBackup,
  deleteAccount,
  deleteCategory,
  deleteSubscription,
  getCategories,
  getAccounts,
  getSubscriptions,
  removeDemoSubscriptions,
  replaceSubscriptions,
  saveCategory,
  saveAccount,
  saveSubscription,
} from "./db";
import {
  emptySubscription,
  type BackupPayload,
  type Account,
  type Category,
  type Filter,
  type Subscription,
} from "./types";
import { daysUntil } from "./utils/date";

/* ── Components ── */
import Sidebar from "./components/layout/Sidebar";
import Topbar from "./components/layout/Topbar";
import Overview from "./components/overview/Overview";
import CalendarView from "./components/calendar/CalendarView";
import CategoryManagement from "./components/categories/CategoryManagement";
import AccountManagement from "./components/accounts/AccountManagement";
import SubscriptionModal from "./components/modals/SubscriptionModal";
import RecordDetails from "./components/modals/RecordDetails";
import CategoryModal from "./components/modals/CategoryModal";
import AccountDetailsModal from "./components/modals/AccountDetailsModal";
import ConfirmDialog from "./components/modals/ConfirmDialog";
import Toast from "./components/shared/Toast";
import BackupView, { type BackupHistoryEntry, type BackupSelection } from "./components/backup/BackupView";
import AccountModal from "./components/modals/AccountModal";

/* ── Helpers ── */
const dateOnly = new Date().toISOString().slice(0, 10);

const reminderTimestamp = (subscription: Subscription) => {
  const reminder = subscription.reminder;
  if (!reminder) return null;
  const parseLocal = (value: string) => {
    const [date, time = "09:00"] = value.split("T");
    const [year, month, day] = date.split("-").map(Number);
    const [hours, minutes] = time.split(":").map(Number);
    return new Date(year, month - 1, day, hours || 0, minutes || 0).getTime();
  };
  if (reminder.mode === "specific") return parseLocal(reminder.remindAt);
  const target = new Date(parseLocal(subscription.renewalDate));
  if (reminder.offsetMonths) {
    target.setMonth(target.getMonth() - reminder.offsetMonths);
  } else {
    target.setTime(target.getTime() - reminder.offsetMinutes * 60_000);
  }
  return target.getTime();
};

export default function App() {
  /* ── State ── */
  const [subscriptions, setSubscriptions] = useState<Subscription[]>([]);
  const [query, setQuery] = useState("");
  const [filter, setFilter] = useState<Filter>("all");
  const [categoryFilter, setCategoryFilter] = useState("all");
  const [accountFilter, setAccountFilter] = useState("all");
  const [view, setView] = useState<"overview" | "calendar" | "categories" | "accounts" | "backup">("overview");
  const [modalOpen, setModalOpen] = useState(false);
  const [editing, setEditing] = useState<Subscription | null>(null);
  const [categories, setCategories] = useState<Category[]>([]);
  const [accounts, setAccounts] = useState<Account[]>([]);
  const [accountModalOpen, setAccountModalOpen] = useState(false);
  const [editingAccount, setEditingAccount] = useState<Account | null>(null);
  const [viewingAccount, setViewingAccount] = useState<Account | null>(null);
  const [categoryModalOpen, setCategoryModalOpen] = useState(false);
  const [editingCategory, setEditingCategory] = useState<Category | null>(null);
  const [mobileNav, setMobileNav] = useState(false);
  const [toast, setToast] = useState("");
  const [calendarDate, setCalendarDate] = useState(() => new Date());
  const [fileRef, setFileRef] = useState<HTMLInputElement | null>(null);
  const [importSelection, setImportSelection] = useState<BackupSelection>({
    subscriptions: true,
    categories: true,
    accounts: true,
  });
  const [details, setDetails] = useState<Subscription | null>(null);
  const [backupHistory, setBackupHistory] = useState<BackupHistoryEntry[]>(() => {
    try {
      const saved = localStorage.getItem("renewora-backup-history");
      const parsed: unknown = saved ? JSON.parse(saved) : [];
      return Array.isArray(parsed) ? parsed : [];
    } catch {
      return [];
    }
  });
  const [confirmDialog, setConfirmDialog] = useState<{
    title: string;
    message: string;
    onConfirm: () => Promise<void>;
  } | null>(null);

  /* ── Effects ── */
  useEffect(() => {
    Promise.all([
      removeDemoSubscriptions().then(getSubscriptions),
      getCategories(),
      getAccounts(),
    ])
      .then(([loadedSubs, loadedCats, loadedAccounts]) => {
        setSubscriptions(loadedSubs);
        setCategories(loadedCats);
        setAccounts(loadedAccounts);
      })
      .catch(() => setToast("Could not load local data"));
  }, []);

  useEffect(() => {
    localStorage.setItem("renewora-backup-history", JSON.stringify(backupHistory));
  }, [backupHistory]);

  useEffect(() => {
    const scheduleReminders = window.reneworaDatabase?.scheduleReminders;
    if (!scheduleReminders) return;
    const reminders = subscriptions
      .map((subscription) => {
        const timestamp = reminderTimestamp(subscription);
        return timestamp && timestamp > Date.now()
          ? {
              id: `${subscription.id}-reminder`,
              timestamp,
              body: `${subscription.name} ${subscription.eventType === "expiry" ? "expires" : "renews"} soon.`,
            }
          : null;
      })
      .filter((reminder): reminder is { id: string; timestamp: number; body: string } => Boolean(reminder));
    scheduleReminders(reminders).catch(() => setToast("Could not schedule reminders"));
  }, [subscriptions]);

  useEffect(() => {
    if (!toast) return;
    const timer = window.setTimeout(() => setToast(""), 3500);
    return () => window.clearTimeout(timer);
  }, [toast]);

  /* ── Derived ── */
  const upcoming = subscriptions.filter(
    (s) => daysUntil(s.renewalDate) >= 0 && daysUntil(s.renewalDate) <= 30
  );
  const overdue = subscriptions.filter((s) => daysUntil(s.renewalDate) < 0);

  const filtered = useMemo(
    () =>
      subscriptions.filter((item) => {
        const needle = query.toLowerCase().trim();
        const catName =
          categories.find((c) => c.id === item.category)?.name ?? item.category;
        const matchesQuery =
          !needle ||
          [
            item.name,
            catName,
            ...item.customFields.flatMap((f) => [f.label, f.value]),
          ].some((v) => v.toLowerCase().includes(needle));
        const rem = daysUntil(item.renewalDate);
        const matchesFilter =
          filter === "all" ||
          (filter === "upcoming" && rem >= 0 && rem <= 30) ||
          (filter === "overdue" && rem < 0);
        const matchesCategory =
          categoryFilter === "all" ||
          item.category === categoryFilter ||
          catName === categoryFilter;
        const matchesAccount =
          accountFilter === "all" ||
          (accountFilter === "unlinked" && !item.accountId) ||
          item.accountId === accountFilter;
        return matchesQuery && matchesFilter && matchesCategory && matchesAccount;
      }),
    [accountFilter, categories, categoryFilter, filter, query, subscriptions]
  );

  /* ── Handlers ── */
  const exportData = (selection: BackupSelection) => {
    const fileName = `renewora-backup-${dateOnly}.json`;
    const payload = {
      ...createBackup(
        selection.subscriptions ? subscriptions : [],
        selection.categories ? categories : [],
        selection.accounts ? accounts : []
      ),
      ...(selection.subscriptions ? {} : { subscriptions: undefined }),
      ...(selection.categories ? {} : { categories: undefined }),
      ...(selection.accounts ? {} : { accounts: undefined }),
    };
    const historyEntry: BackupHistoryEntry = {
      id: crypto.randomUUID(),
      type: "export",
      fileName,
      date: new Date().toISOString(),
      recordCount: selection.subscriptions ? subscriptions.length : undefined,
      itemSummary: [
        selection.subscriptions && `${subscriptions.length} records`,
        selection.categories && `${categories.length} categories`,
        selection.accounts && `${accounts.length} accounts`,
      ].filter(Boolean).join(", "),
    };
    const url = URL.createObjectURL(
      new Blob([JSON.stringify(payload, null, 2)], {
        type: "application/json",
      })
    );
    const a = document.createElement("a");
    a.href = url;
    a.download = fileName;
    a.click();
    URL.revokeObjectURL(url);
    setBackupHistory((current) => [
      historyEntry,
      ...current,
    ].slice(0, 50));
    setToast("Backup exported");
  };

  const importData = async (event: React.ChangeEvent<HTMLInputElement>, selection: BackupSelection) => {
    const file = event.target.files?.[0];
    event.target.value = "";
    if (!file) return;
    try {
      const parsed: unknown = JSON.parse(await file.text());
      if (!parsed || typeof parsed !== "object") throw new Error("Invalid backup format");
      const backup = parsed as BackupPayload;
      const incoming = selection.subscriptions ? backup.subscriptions : undefined;
      const incomingCategories = selection.categories ? backup.categories : undefined;
      const incomingAccounts = selection.accounts ? backup.accounts : undefined;
      if (selection.subscriptions && !Array.isArray(incoming)) throw new Error("This backup has no records to import");
      if (selection.categories && !Array.isArray(incomingCategories)) throw new Error("This backup has no categories to import");
      if (selection.accounts && !Array.isArray(incomingAccounts)) throw new Error("This backup has no accounts to import");
      const records = incoming ?? [];
      if (
        !records.every(
          (i) =>
            i &&
            typeof i === "object" &&
            typeof i.id === "string" &&
            typeof i.name === "string" &&
            typeof i.renewalDate === "string" &&
            (i.eventType === "renewal" || i.eventType === "expiry") &&
            typeof i.category === "string" &&
            Array.isArray(i.customFields)
        )
      )
        throw new Error("Some records are missing required fields");
      if (selection.accounts) {
        if (!incomingAccounts!.every((account) => account && typeof account.id === "string" && typeof account.email === "string" && (account.phone == null || typeof account.phone === "string") && (account.password == null || typeof account.password === "string"))) throw new Error("Some accounts are missing required fields");
        const normalizedAccounts = incomingAccounts!.map((account) => ({
          ...account,
          phone: account.phone ?? "",
          password: account.password ?? null,
        }));
        for (const account of normalizedAccounts) await saveAccount(account);
        setAccounts((current) => {
          const byId = new Map(current.map((item) => [item.id, item]));
          normalizedAccounts.forEach((item) => byId.set(item.id, item));
          return [...byId.values()].sort((a, b) => a.email.localeCompare(b.email));
        });
      }
      if (selection.categories) {
        if (!incomingCategories!.every((category) => category && typeof category.id === "string" && typeof category.name === "string" && Array.isArray(category.customFields))) throw new Error("Some categories are missing required fields");
        for (const category of incomingCategories!) await saveCategory(category);
        setCategories((current) => {
          const byId = new Map(current.map((item) => [item.id, item]));
          incomingCategories!.forEach((item) => byId.set(item.id, item));
          return [...byId.values()].sort((a, b) => a.name.localeCompare(b.name));
        });
      }
      if (selection.subscriptions) {
        const validAccountIds = new Set((selection.accounts ? [...accounts, ...incomingAccounts!.map((account) => ({ ...account, phone: account.phone ?? "", password: account.password ?? null }))] : accounts).map((account) => account.id));
        const byId = new Map(subscriptions.map((s) => [s.id, s]));
        records.forEach((s) => byId.set(s.id, validAccountIds.has(s.accountId ?? "") ? s : { ...s, accountId: undefined }));
        const merged = [...byId.values()];
        await replaceSubscriptions(merged);
        setSubscriptions(merged.sort((a, b) => a.renewalDate.localeCompare(b.renewalDate)));
      }
      const historyEntry: BackupHistoryEntry = {
        id: crypto.randomUUID(),
        type: "import",
        fileName: file.name,
        date: new Date().toISOString(),
        recordCount: selection.subscriptions ? records.length : undefined,
        itemSummary: [
          selection.subscriptions && `${records.length} records`,
          selection.categories && `${incomingCategories!.length} categories`,
          selection.accounts && `${incomingAccounts!.length} accounts`,
        ].filter(Boolean).join(", "),
      };
      setBackupHistory((current) => [
        historyEntry,
        ...current,
      ].slice(0, 50));
      setToast(
        `${[
          selection.subscriptions && `${records.length} records`,
          selection.categories && `${incomingCategories!.length} categories`,
          selection.accounts && `${incomingAccounts!.length} accounts`,
        ].filter(Boolean).join(", ")} imported`
      );
    } catch (err) {
      setToast(err instanceof Error ? err.message : "Could not import backup");
    }
  };

  const remove = async (item: Subscription) => {
    setConfirmDialog({
      title: "Delete record?",
      message: `Delete ${item.name}? This action cannot be undone.`,
      onConfirm: async () => {
        await deleteSubscription(item.id);
        setSubscriptions((cur) => cur.filter((s) => s.id !== item.id));
        setConfirmDialog(null);
        setToast(`${item.name} deleted`);
      },
    });
  };

  const bulkRemoveSubscriptions = async (ids: string[]) => {
    setConfirmDialog({
      title: "Delete records?",
      message: `Delete ${ids.length} selected record${ids.length === 1 ? "" : "s"}? This action cannot be undone.`,
      onConfirm: async () => {
        await bulkDeleteSubscriptions(ids);
        setSubscriptions((cur) => cur.filter((s) => !ids.includes(s.id)));
        setConfirmDialog(null);
        setToast(`${ids.length} record${ids.length === 1 ? "" : "s"} deleted`);
      },
    });
  };

  const save = async (data: Subscription) => {
    await saveSubscription(data);
    setSubscriptions((cur) =>
      cur.some((s) => s.id === data.id)
        ? cur.map((s) => (s.id === data.id ? data : s))
        : [...cur, data].sort((a, b) =>
            a.renewalDate.localeCompare(b.renewalDate)
          )
    );
    setModalOpen(false);
    setToast(editing ? "Record updated" : "Record added");
  };

  const saveDetails = async (data: Subscription) => {
    await saveSubscription(data);
    setSubscriptions((current) =>
      current.map((subscription) => (subscription.id === data.id ? data : subscription))
    );
    setDetails(data);
    setToast("Record list fields updated");
  };

  const openCreate = () => {
    setEditing(null);
    setModalOpen(true);
  };

  const navigate = (next: "overview" | "calendar" | "categories" | "accounts" | "backup") => {
    setView(next);
    setMobileNav(false);
  };

  const saveAccountData = async (data: Account) => {
    const saved = await saveAccount(data);
    setAccounts((current) =>
      (current.some((account) => account.id === saved.id)
        ? current.map((account) => account.id === saved.id ? saved : account)
        : [...current, saved]).sort((a, b) => a.email.localeCompare(b.email))
    );
    setAccountModalOpen(false);
    setToast(editingAccount ? "Account updated" : "Account added");
  };

  const removeAccount = async (account: Account) => {
    setConfirmDialog({
      title: "Delete account?",
      message: `Delete ${account.email}? Records using it will remain without an account.`,
      onConfirm: async () => {
        await deleteAccount(account.id);
        setAccounts((current) => current.filter((item) => item.id !== account.id));
        setSubscriptions((current) => current.map((item) => item.accountId === account.id ? { ...item, accountId: undefined } : item));
        setConfirmDialog(null);
        setToast(`${account.email} deleted`);
      },
    });
  };

  const bulkRemoveAccounts = async (ids: string[]) => {
    setConfirmDialog({
      title: "Delete accounts?",
      message: `Delete ${ids.length} selected account${ids.length === 1 ? "" : "s"}? Records using them will remain without an account.`,
      onConfirm: async () => {
        await bulkDeleteAccounts(ids);
        setAccounts((current) => current.filter((item) => !ids.includes(item.id)));
        setSubscriptions((current) =>
          current.map((item) =>
            item.accountId && ids.includes(item.accountId)
              ? { ...item, accountId: undefined }
              : item
          )
        );
        setConfirmDialog(null);
        setToast(`${ids.length} account${ids.length === 1 ? "" : "s"} deleted`);
      },
    });
  };

  const saveCategoryData = async (data: Category) => {
    const saved = await saveCategory(data);
    setCategories((cur) =>
      cur.some((c) => c.id === saved.id)
        ? cur
            .map((c) => (c.id === saved.id ? saved : c))
            .sort((a, b) => a.name.localeCompare(b.name))
        : [...cur, saved].sort((a, b) => a.name.localeCompare(b.name))
    );
    setCategoryModalOpen(false);
    setToast(editingCategory ? "Category updated" : "Category added");
  };

  const removeCategory = async (category: Category) => {
    setConfirmDialog({
      title: "Delete category?",
      message: `Delete ${category.name}? Records using it will be kept.`,
      onConfirm: async () => {
        await deleteCategory(category.id);
        setCategories((cur) => cur.filter((c) => c.id !== category.id));
        setConfirmDialog(null);
        setToast(`${category.name} deleted`);
      },
    });
  };

  const bulkRemoveCategories = async (ids: string[]) => {
    setConfirmDialog({
      title: "Delete categories?",
      message: `Delete ${ids.length} selected categor${ids.length === 1 ? "y" : "ies"}? Records using them will be kept.`,
      onConfirm: async () => {
        await bulkDeleteCategories(ids);
        setCategories((cur) => cur.filter((c) => !ids.includes(c.id)));
        setConfirmDialog(null);
        setToast(`${ids.length} categor${ids.length === 1 ? "y" : "ies"} deleted`);
      },
    });
  };

  /* ── Render ── */
  return (
    <div className="app-shell">
      <Sidebar
        view={view}
        mobileNav={mobileNav}
        onNavigate={navigate}
      />

      {mobileNav && (
        <button
          className="mobile-overlay"
          onClick={() => setMobileNav(false)}
          aria-label="Close navigation"
        />
      )}

      <main className="main-content">
        <Topbar
          view={view}
          onMenuClick={() => setMobileNav(true)}
          onHelp={(message) => setToast(message)}
        />

        {view === "calendar" ? (
          <CalendarView
            subscriptions={subscriptions}
            accounts={accounts}
            onAdd={openCreate}
            onSelect={(item) => setDetails(item)}
            calendarDate={calendarDate}
            setCalendarDate={setCalendarDate}
          />
        ) : view === "categories" ? (
          <CategoryManagement
            categories={categories}
            onAdd={() => {
              setEditingCategory(null);
              setCategoryModalOpen(true);
            }}
            onEdit={(cat) => {
              setEditingCategory(cat);
              setCategoryModalOpen(true);
            }}
            onDelete={removeCategory}
            onBulkDelete={bulkRemoveCategories}
          />
        ) : view === "accounts" ? (
          <AccountManagement
            accounts={accounts}
            categories={categories}
            subscriptions={subscriptions}
            onAdd={() => {
              setEditingAccount(null);
              setAccountModalOpen(true);
            }}
            onView={(account) => setViewingAccount(account)}
            onEdit={(account) => {
              setEditingAccount(account);
              setAccountModalOpen(true);
            }}
            onDelete={removeAccount}
            onBulkDelete={bulkRemoveAccounts}
          />
        ) : view === "backup" ? (
          <BackupView
            history={backupHistory}
            counts={{ subscriptions: subscriptions.length, categories: categories.length, accounts: accounts.length }}
            onImport={(selection) => {
              setImportSelection(selection);
              fileRef?.click();
            }}
            onExport={exportData}
          />
        ) : (
          <Overview
            categories={categories}
            accounts={accounts}
            subscriptions={subscriptions}
            filtered={filtered}
            query={query}
            setQuery={setQuery}
            filter={filter}
            setFilter={setFilter}
            categoryFilter={categoryFilter}
            setCategoryFilter={setCategoryFilter}
            accountFilter={accountFilter}
            setAccountFilter={setAccountFilter}
            upcoming={upcoming}
            overdue={overdue}
            onAdd={openCreate}
            onEdit={(item) => {
              setEditing(item);
              setModalOpen(true);
            }}
            onView={setDetails}
            onDelete={remove}
            onBulkDelete={bulkRemoveSubscriptions}
            onViewAccount={(account) => setViewingAccount(account)}
          />
        )}
      </main>

      {/* Hidden file input for import */}
      <input
        ref={setFileRef}
        type="file"
        accept="application/json,.json"
        hidden
        onChange={(event) => importData(event, importSelection)}
      />

      {/* Modals */}
      {modalOpen && (
        <SubscriptionModal
          initial={editing}
          categories={categories}
          accounts={accounts}
          subscriptions={subscriptions}
          onClose={() => setModalOpen(false)}
          onSave={save}
        />
      )}

      {viewingAccount && (
        <AccountDetailsModal
          account={viewingAccount}
          categories={categories}
          subscriptions={subscriptions}
          onClose={() => setViewingAccount(null)}
          onEdit={(account) => {
            setViewingAccount(null);
            setEditingAccount(account);
            setAccountModalOpen(true);
          }}
        />
      )}

      {details && (
        <RecordDetails
          item={details}
          categories={categories}
          accounts={accounts}
          onClose={() => setDetails(null)}
          onSave={saveDetails}
        />
      )}

      {categoryModalOpen && (
        <CategoryModal
          initial={editingCategory}
          onClose={() => setCategoryModalOpen(false)}
          onSave={saveCategoryData}
        />
      )}

      {accountModalOpen && (
        <AccountModal
          initial={editingAccount}
          onClose={() => setAccountModalOpen(false)}
          onSave={saveAccountData}
        />
      )}

      {confirmDialog && (
        <ConfirmDialog
          title={confirmDialog.title}
          message={confirmDialog.message}
          onClose={() => setConfirmDialog(null)}
          onConfirm={confirmDialog.onConfirm}
        />
      )}

      {/* Toast */}
      {toast && <Toast message={toast} />}
    </div>
  );
}
