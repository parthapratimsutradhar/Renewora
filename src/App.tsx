import { useEffect, useMemo, useState } from "react";
import React from "react";
import {
  createBackup,
  deleteCategory,
  deleteSubscription,
  getCategories,
  getSubscriptions,
  removeDemoSubscriptions,
  replaceSubscriptions,
  saveCategory,
  saveSubscription,
} from "./db";
import {
  emptySubscription,
  type BackupPayload,
  type Category,
  type Filter,
  type Subscription,
} from "./types";

/* ── Components ── */
import Sidebar from "./components/layout/Sidebar";
import Topbar from "./components/layout/Topbar";
import Overview from "./components/overview/Overview";
import CalendarView from "./components/calendar/CalendarView";
import CategoryManagement from "./components/categories/CategoryManagement";
import SubscriptionModal from "./components/modals/SubscriptionModal";
import RecordDetails from "./components/modals/RecordDetails";
import CategoryModal from "./components/modals/CategoryModal";
import ConfirmDialog from "./components/modals/ConfirmDialog";
import Toast from "./components/shared/Toast";
import BackupView, { type BackupHistoryEntry } from "./components/backup/BackupView";

/* ── Helpers ── */
const dateOnly = new Date().toISOString().slice(0, 10);
const daysUntil = (date: string) =>
  Math.ceil(
    (new Date(`${date}T12:00:00`).getTime() -
      new Date(`${dateOnly}T12:00:00`).getTime()) /
      86400000
  );

export default function App() {
  /* ── State ── */
  const [subscriptions, setSubscriptions] = useState<Subscription[]>([]);
  const [query, setQuery] = useState("");
  const [filter, setFilter] = useState<Filter>("all");
  const [categoryFilter, setCategoryFilter] = useState("all");
  const [view, setView] = useState<"overview" | "calendar" | "categories" | "backup">("overview");
  const [modalOpen, setModalOpen] = useState(false);
  const [editing, setEditing] = useState<Subscription | null>(null);
  const [categories, setCategories] = useState<Category[]>([]);
  const [categoryModalOpen, setCategoryModalOpen] = useState(false);
  const [editingCategory, setEditingCategory] = useState<Category | null>(null);
  const [mobileNav, setMobileNav] = useState(false);
  const [toast, setToast] = useState("");
  const [calendarDate, setCalendarDate] = useState(() => new Date());
  const [fileRef, setFileRef] = useState<HTMLInputElement | null>(null);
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
    ])
      .then(([loadedSubs, loadedCats]) => {
        setSubscriptions(loadedSubs);
        setCategories(loadedCats);
      })
      .catch(() => setToast("Could not load local data"));
  }, []);

  useEffect(() => {
    localStorage.setItem("renewora-backup-history", JSON.stringify(backupHistory));
  }, [backupHistory]);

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
        return matchesQuery && matchesFilter && matchesCategory;
      }),
    [categories, categoryFilter, filter, query, subscriptions]
  );

  /* ── Handlers ── */
  const exportData = () => {
    const fileName = `renewora-backup-${dateOnly}.json`;
    const historyEntry: BackupHistoryEntry = {
      id: crypto.randomUUID(),
      type: "export",
      fileName,
      date: new Date().toISOString(),
      recordCount: subscriptions.length,
    };
    const url = URL.createObjectURL(
      new Blob([JSON.stringify(createBackup(subscriptions), null, 2)], {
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
    ].slice(0, 20));
    setToast("Backup exported");
  };

  const importData = async (event: React.ChangeEvent<HTMLInputElement>) => {
    const file = event.target.files?.[0];
    event.target.value = "";
    if (!file) return;
    try {
      const parsed: unknown = JSON.parse(await file.text());
      if (
        !parsed ||
        typeof parsed !== "object" ||
        !("subscriptions" in parsed) ||
        !Array.isArray((parsed as BackupPayload).subscriptions)
      )
        throw new Error("Invalid backup format");
      const incoming = (parsed as BackupPayload).subscriptions;
      if (
        !incoming.every(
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
      const byId = new Map(subscriptions.map((s) => [s.id, s]));
      incoming.forEach((s) => byId.set(s.id, s));
      const merged = [...byId.values()];
      await replaceSubscriptions(merged);
      setSubscriptions(
        merged.sort((a, b) => a.renewalDate.localeCompare(b.renewalDate))
      );
      const historyEntry: BackupHistoryEntry = {
        id: crypto.randomUUID(),
        type: "import",
        fileName: file.name,
        date: new Date().toISOString(),
        recordCount: incoming.length,
      };
      setBackupHistory((current) => [
        historyEntry,
        ...current,
      ].slice(0, 20));
      setToast(
        `${incoming.length} record${incoming.length === 1 ? "" : "s"} imported`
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

  const navigate = (next: "overview" | "calendar" | "categories" | "backup") => {
    setView(next);
    setMobileNav(false);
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
          />
        ) : view === "backup" ? (
          <BackupView
            history={backupHistory}
            onImport={() => fileRef?.click()}
            onExport={exportData}
          />
        ) : (
          <Overview
            categories={categories}
            subscriptions={subscriptions}
            filtered={filtered}
            query={query}
            setQuery={setQuery}
            filter={filter}
            setFilter={setFilter}
            categoryFilter={categoryFilter}
            setCategoryFilter={setCategoryFilter}
            upcoming={upcoming}
            overdue={overdue}
            onAdd={openCreate}
            onEdit={(item) => {
              setEditing(item);
              setModalOpen(true);
            }}
            onView={setDetails}
            onDelete={remove}
          />
        )}
      </main>

      {/* Hidden file input for import */}
      <input
        ref={setFileRef}
        type="file"
        accept="application/json,.json"
        hidden
        onChange={importData}
      />

      {/* Modals */}
      {modalOpen && (
        <SubscriptionModal
          initial={editing}
          categories={categories}
          onClose={() => setModalOpen(false)}
          onSave={save}
        />
      )}

      {details && (
        <RecordDetails
          item={details}
          categories={categories}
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
