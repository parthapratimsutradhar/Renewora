import { useEffect, useMemo, useRef, useState } from "react";
import { Archive, ArrowDownToLine, ArrowUpFromLine, Bell, CalendarDays, Check, ChevronRight, CircleHelp, Cloud, CreditCard, Filter as FilterIcon, LayoutDashboard, Menu, MoreHorizontal, Pencil, Plus, Search, Settings, Trash2, X } from "lucide-react";
import React from "react";
import { createBackup, deleteSubscription, getSubscriptions, removeDemoSubscriptions, replaceSubscriptions, saveSubscription } from "./db";
import { emptySubscription, type BackupPayload, type Filter, type Subscription } from "./types";

const dateOnly = new Date().toISOString().slice(0, 10);
const formatDate = (date: string) => new Intl.DateTimeFormat("en-US", { month: "short", day: "numeric", year: "numeric" }).format(new Date(`${date}T12:00:00`));
const daysUntil = (date: string) => Math.ceil((new Date(`${date}T12:00:00`).getTime() - new Date(`${dateOnly}T12:00:00`).getTime()) / 86400000);
const money = (value: number, code: string) => new Intl.NumberFormat("en-US", { style: "currency", currency: code || "USD" }).format(value);
const initials = (name: string) => name.split(/\s+/).map((part) => part[0]).join("").slice(0, 2).toUpperCase();
const colors = ["violet", "blue", "orange", "green", "pink", "cyan"];
const colorFor = (name: string) => colors[name.charCodeAt(0) % colors.length];

export default function App() {
  const [subscriptions, setSubscriptions] = useState<Subscription[]>([]);
  const [query, setQuery] = useState("");
  const [filter, setFilter] = useState<Filter>("all");
  const [modalOpen, setModalOpen] = useState(false);
  const [editing, setEditing] = useState<Subscription | null>(null);
  const [mobileNav, setMobileNav] = useState(false);
  const [toast, setToast] = useState("");
  const fileRef = useRef<HTMLInputElement>(null);

  useEffect(() => {
    removeDemoSubscriptions()
      .then(getSubscriptions)
      .then(setSubscriptions)
      .catch(() => setToast("Could not load local data"));
  }, []);
  useEffect(() => { if (!toast) return; const timer = window.setTimeout(() => setToast(""), 3500); return () => window.clearTimeout(timer); }, [toast]);
  const stats = useMemo(() => {
    const active = subscriptions.filter((item) => item.status === "active");
    const upcoming = active.filter((item) => daysUntil(item.renewalDate) >= 0 && daysUntil(item.renewalDate) <= 30);
    const overdue = active.filter((item) => daysUntil(item.renewalDate) < 0);
    return { active, upcoming, overdue, monthly: active.reduce((sum, item) => sum + item.price, 0) };
  }, [subscriptions]);
  const filtered = useMemo(() => subscriptions.filter((item) => {
    const needle = query.toLowerCase().trim();
    const matchesQuery = !needle || [item.name, item.platform, item.username].some((value) => value.toLowerCase().includes(needle));
    const remaining = daysUntil(item.renewalDate);
    const matchesFilter = filter === "all" || (filter === "upcoming" && item.status === "active" && remaining >= 0 && remaining <= 30) || (filter === "overdue" && item.status === "active" && remaining < 0) || (filter === "paused" && item.status === "paused");
    return matchesQuery && matchesFilter;
  }), [filter, query, subscriptions]);
  const openCreate = () => { setEditing(null); setModalOpen(true); };
  const exportData = () => {
    const url = URL.createObjectURL(new Blob([JSON.stringify(createBackup(subscriptions), null, 2)], { type: "application/json" }));
    const anchor = document.createElement("a"); anchor.href = url; anchor.download = `renewora-backup-${dateOnly}.json`; anchor.click(); URL.revokeObjectURL(url); setToast("Backup exported");
  };
  const importData = async (event: React.ChangeEvent<HTMLInputElement>) => {
    const file = event.target.files?.[0]; event.target.value = ""; if (!file) return;
    try {
      const parsed: unknown = JSON.parse(await file.text());
      if (!parsed || typeof parsed !== "object" || !("subscriptions" in parsed) || !Array.isArray((parsed as BackupPayload).subscriptions)) throw new Error("Invalid backup format");
      const incoming = (parsed as BackupPayload).subscriptions;
      if (!incoming.every((item) => item && typeof item === "object" && typeof item.id === "string" && typeof item.name === "string" && typeof item.renewalDate === "string" && (item.status === "active" || item.status === "paused"))) throw new Error("Some subscriptions are missing required fields");
      const byId = new Map(subscriptions.map((item) => [item.id, item])); incoming.forEach((item) => byId.set(item.id, item));
      const merged = [...byId.values()]; await replaceSubscriptions(merged); setSubscriptions(merged.sort((a, b) => a.renewalDate.localeCompare(b.renewalDate))); setToast(`${incoming.length} subscription${incoming.length === 1 ? "" : "s"} imported`);
    } catch (error) { setToast(error instanceof Error ? error.message : "Could not import backup"); }
  };
  const remove = async (item: Subscription) => { if (!window.confirm(`Delete ${item.name}?`)) return; await deleteSubscription(item.id); setSubscriptions((current) => current.filter((entry) => entry.id !== item.id)); setToast(`${item.name} deleted`); };
  const save = async (data: Subscription) => { await saveSubscription(data); setSubscriptions((current) => current.some((entry) => entry.id === data.id) ? current.map((entry) => entry.id === data.id ? data : entry) : [...current, data].sort((a, b) => a.renewalDate.localeCompare(b.renewalDate))); setModalOpen(false); setToast(editing ? "Subscription updated" : "Subscription added"); };

  return <div className="app-shell">
    <aside className={`sidebar ${mobileNav ? "sidebar-open" : ""}`}><div className="brand"><img className="brand-logo" src="./logo.svg" alt="Renewora" /></div><nav><p className="nav-label">Workspace</p><button className="nav-item active" onClick={() => { setFilter("all"); setMobileNav(false); }}><LayoutDashboard size={18} /> Overview</button><button className="nav-item" onClick={() => { openCreate(); setMobileNav(false); }}><Plus size={18} /> Add subscription <span className="nav-shortcut">⌘ N</span></button><button className="nav-item" onClick={() => { setFilter("upcoming"); setMobileNav(false); }}><Bell size={18} /> Reminders <span className="badge">{stats.upcoming.length}</span></button><p className="nav-label nav-spaced">Manage</p><button className="nav-item" onClick={exportData}><ArrowDownToLine size={18} /> Export backup</button><button className="nav-item" onClick={() => fileRef.current?.click()}><ArrowUpFromLine size={18} /> Import backup</button></nav><div className="sidebar-bottom"><div className="privacy-card"><Cloud size={17} /><div><strong>Private by design</strong><span>Your data stays on this device.</span></div></div><button className="nav-item" onClick={() => setToast("Settings are managed locally in this app.")}><Settings size={18} /> Settings</button><div className="profile"><div className="avatar">AM</div><div><strong>Alex Morgan</strong><span>Personal workspace</span></div><MoreHorizontal size={17} /></div></div></aside>
    {mobileNav && <button className="mobile-overlay" onClick={() => setMobileNav(false)} aria-label="Close navigation" />}
    <main className="main-content"><header className="topbar"><button className="mobile-menu" onClick={() => setMobileNav(true)}><Menu /></button><div className="breadcrumbs">Workspace <ChevronRight size={14} /> <strong>Overview</strong></div><div className="top-actions"><button className="icon-button" onClick={() => setToast("Add subscriptions, then use Export backup to keep a copy of your data.")} aria-label="Help"><CircleHelp size={18} /></button><button className="icon-button notification" onClick={() => setFilter("upcoming")} aria-label="Show upcoming renewals"><Bell size={18} /><i /></button><div className="top-avatar">AM</div></div></header>
      <section className="content"><div className="page-heading"><div><p className="eyebrow">Sunday, September 13, 2026</p><h1>Good evening, Alex <span>✦</span></h1><p className="subheading">Here&apos;s what&apos;s happening with your subscriptions.</p></div><button className="primary-button" onClick={openCreate}><Plus size={18} /> Add subscription</button></div>
        <div className="stat-grid"><StatCard icon={<CreditCard />} label="Monthly spend" value={money(stats.monthly, "USD")} helper="Across active subscriptions" accent="violet" /><StatCard icon={<CalendarDays />} label="Active subscriptions" value={String(stats.active.length)} helper="Everything currently tracked" accent="blue" /><StatCard icon={<Bell />} label="Renewing soon" value={String(stats.upcoming.length)} helper="Within the next 30 days" accent="orange" /><StatCard icon={<Archive />} label="Needs attention" value={String(stats.overdue.length)} helper={stats.overdue.length ? "Past renewal date" : "You are all caught up"} accent={stats.overdue.length ? "red" : "green"} /></div>
        <div className="section-heading"><div><h2>Your subscriptions</h2><p>Keep your recurring services organized in one place.</p></div><button className="text-button" onClick={exportData}><ArrowDownToLine size={16} /> Export data</button></div>
        <div className="toolbar"><div className="search-box"><Search size={17} /><input placeholder="Search subscriptions..." value={query} onChange={(event) => setQuery(event.target.value)} /></div><div className="filter-tabs">{(["all", "upcoming", "overdue", "paused"] as Filter[]).map((item) => <button key={item} className={filter === item ? "selected" : ""} onClick={() => setFilter(item)}>{item[0].toUpperCase() + item.slice(1)}{item === "all" && <span>{subscriptions.length}</span>}</button>)}</div><button className="filter-button" onClick={() => setToast("Use the tabs to filter by renewal status.")}><FilterIcon size={16} /> Filters</button></div>
        <div className="subscription-list">{filtered.length === 0 ? <div className="empty-state"><Search size={28} /><h3>No subscriptions found</h3><p>Try a different search or add a new subscription.</p><button className="secondary-button" onClick={openCreate}><Plus size={16} /> Add subscription</button></div> : filtered.map((item) => <SubscriptionRow key={item.id} item={item} onEdit={(entry) => { setEditing(entry); setModalOpen(true); }} onDelete={remove} />)}</div><div className="footer-note"><Check size={15} /> All changes are saved locally on your device</div>
      </section></main>
    <input ref={fileRef} type="file" accept="application/json,.json" hidden onChange={importData} />{modalOpen && <SubscriptionModal initial={editing} onClose={() => setModalOpen(false)} onSave={save} />}{toast && <div className="toast"><Check size={17} /> {toast}</div>}
  </div>;
}

function StatCard({ icon, label, value, helper, accent }: { icon: React.ReactNode; label: string; value: string; helper: string; accent: string }) { return <div className="stat-card"><div className={`stat-icon ${accent}`}>{icon}</div><div><p>{label}</p><strong>{value}</strong><span>{helper}</span></div></div>; }
function SubscriptionRow({ item, onEdit, onDelete }: { item: Subscription; onEdit: (item: Subscription) => void; onDelete: (item: Subscription) => void }) {
  const remaining = daysUntil(item.renewalDate); const urgency = item.status === "paused" ? "paused" : remaining < 0 ? "overdue" : remaining <= 7 ? "soon" : "normal";
  return <article className="subscription-row"><div className={`service-icon ${colorFor(item.name)}`}>{initials(item.name)}</div><div className="service-info"><strong>{item.name}</strong><span>{item.username}</span></div><div className="platform-cell"><span>{item.platform}</span></div><div className="renewal-cell"><span className={`status-dot ${urgency}`} /><div><strong>{item.status === "paused" ? "Paused" : remaining < 0 ? `${Math.abs(remaining)}d overdue` : remaining === 0 ? "Today" : `In ${remaining} days`}</strong><span>{formatDate(item.renewalDate)}</span></div></div><div className="price-cell"><strong>{money(item.price, item.currency)}</strong><span>monthly</span></div><div className="row-actions"><button onClick={() => onEdit(item)} aria-label={`Edit ${item.name}`}><Pencil size={15} /></button><button onClick={() => onDelete(item)} aria-label={`Delete ${item.name}`}><Trash2 size={15} /></button></div></article>;
}

function SubscriptionModal({ initial, onClose, onSave }: { initial: Subscription | null; onClose: () => void; onSave: (data: Subscription) => Promise<void> }) {
  const [form, setForm] = useState(() => initial ? { ...initial, extraFields: [...initial.extraFields] } : { ...emptySubscription }); const [saving, setSaving] = useState(false);
  const update = (key: keyof typeof form, value: string | number) => setForm((current) => ({ ...current, [key]: value }));
  const submit = async (event: React.FormEvent) => { event.preventDefault(); if (!form.name.trim() || !form.renewalDate) return; setSaving(true); await onSave({ ...form, name: form.name.trim(), id: initial?.id ?? crypto.randomUUID(), createdAt: initial?.createdAt ?? new Date().toISOString(), updatedAt: new Date().toISOString() }); setSaving(false); };
  const addField = () => setForm((current) => ({ ...current, extraFields: [...current.extraFields, { id: crypto.randomUUID(), label: "", value: "" }] }));
  return <div className="modal-backdrop" onMouseDown={(event) => event.target === event.currentTarget && onClose()}><form className="modal" onSubmit={submit}><div className="modal-header"><div><p className="eyebrow">{initial ? "Update details" : "New subscription"}</p><h2>{initial ? "Edit subscription" : "Add a subscription"}</h2></div><button type="button" className="close-button" onClick={onClose}><X size={19} /></button></div><div className="form-grid"><label>Service name<input autoFocus required value={form.name} onChange={(e) => update("name", e.target.value)} placeholder="e.g. Netflix" /></label><label>Platform / provider<input value={form.platform} onChange={(e) => update("platform", e.target.value)} placeholder="e.g. Entertainment" /></label><label>Username or email<input value={form.username} onChange={(e) => update("username", e.target.value)} placeholder="you@example.com" /></label><label>Renewal / expiry date<input required type="date" value={form.renewalDate} onChange={(e) => update("renewalDate", e.target.value)} /></label><label>Price<input type="number" min="0" step="0.01" value={form.price} onChange={(e) => update("price", Number(e.target.value))} /></label><label>Currency<select value={form.currency} onChange={(e) => update("currency", e.target.value)}><option>USD</option><option>EUR</option><option>GBP</option><option>INR</option><option>AUD</option></select></label><label>Status<select value={form.status} onChange={(e) => update("status", e.target.value)}><option value="active">Active</option><option value="paused">Paused</option></select></label><label className="wide">Notes<textarea value={form.notes} onChange={(e) => update("notes", e.target.value)} placeholder="Anything you want to remember..." rows={3} /></label></div><div className="extra-header"><div><h3>Extra fields</h3><p>Add plan, seats, account owner, or any custom detail.</p></div><button type="button" className="small-button" onClick={addField}><Plus size={14} /> Add field</button></div>{form.extraFields.map((field) => <div className="extra-row" key={field.id}><input placeholder="Field name" value={field.label} onChange={(e) => setForm((current) => ({ ...current, extraFields: current.extraFields.map((entry) => entry.id === field.id ? { ...entry, label: e.target.value } : entry) }))} /><input placeholder="Value" value={field.value} onChange={(e) => setForm((current) => ({ ...current, extraFields: current.extraFields.map((entry) => entry.id === field.id ? { ...entry, value: e.target.value } : entry) }))} /><button type="button" onClick={() => setForm((current) => ({ ...current, extraFields: current.extraFields.filter((entry) => entry.id !== field.id) }))}><Trash2 size={15} /></button></div>)}<div className="modal-actions"><button type="button" className="secondary-button" onClick={onClose}>Cancel</button><button className="primary-button" disabled={saving}>{saving ? "Saving..." : initial ? "Save changes" : "Add subscription"}</button></div></form></div>;
}
