import { Archive, ArrowDownToLine, ArrowUpFromLine, CalendarDays, Check, Plus, Search } from "lucide-react";
import React from "react";
import type { Category, Filter, Subscription } from "../../types";
import StatCard from "./StatCard";
import SubscriptionRow from "./SubscriptionRow";
import SelectField from "../shared/SelectField";

interface OverviewProps {
  categories: Category[];
  subscriptions: Subscription[];
  filtered: Subscription[];
  query: string;
  setQuery: (value: string) => void;
  filter: Filter;
  setFilter: (value: Filter) => void;
  categoryFilter: string;
  setCategoryFilter: (value: string) => void;
  upcoming: Subscription[];
  overdue: Subscription[];
  onAdd: () => void;
  onEdit: (item: Subscription) => void;
  onView: (item: Subscription) => void;
  onDelete: (item: Subscription) => void;
  onExport: () => void;
  onImport: () => void;
}

export default function Overview({
  categories,
  subscriptions,
  filtered,
  query,
  setQuery,
  filter,
  setFilter,
  categoryFilter,
  setCategoryFilter,
  upcoming,
  overdue,
  onAdd,
  onEdit,
  onView,
  onDelete,
  onExport,
  onImport,
}: OverviewProps) {
  const today = new Intl.DateTimeFormat("en-US", {
    weekday: "long",
    month: "long",
    day: "numeric",
    year: "numeric",
  }).format(new Date());

  return (
    <section className="content">
      {/* Page Header */}
      <div className="page-heading">
        <div>
          <p className="eyebrow">{today}</p>
          <h1>
            Your renewal workspace <span>✦</span>
          </h1>
          <p className="subheading">
            Track any kind of renewal or expiry with fields you define.
          </p>
        </div>
        <button className="primary-button" onClick={onAdd}>
          <Plus size={18} /> Add record
        </button>
      </div>

      {/* Stat Cards */}
      <div className="stat-grid">
        <StatCard
          icon={<Archive />}
          label="Total records"
          value={String(subscriptions.length)}
          helper="Everything currently tracked"
          accent="violet"
        />
        <StatCard
          icon={<CalendarDays />}
          label="Upcoming"
          value={String(upcoming.length)}
          helper="Within the next 30 days"
          accent="blue"
        />
        <StatCard
          icon={<CalendarDays />}
          label="Renewals"
          value={String(subscriptions.filter((s) => s.eventType === "renewal").length)}
          helper="Scheduled renewal dates"
          accent="orange"
        />
        <StatCard
          icon={<CalendarDays />}
          label="Expiries"
          value={String(subscriptions.filter((s) => s.eventType === "expiry").length)}
          helper="Scheduled expiry dates"
          accent={overdue.length ? "red" : "green"}
        />
      </div>

      {/* Section Heading */}
      <div className="section-heading">
        <div>
          <h2>Your records</h2>
          <p>Use categories and custom fields to organize anything.</p>
        </div>
        <div className="data-actions">
          <button className="text-button" onClick={onImport}>
            <ArrowUpFromLine size={16} /> Import data
          </button>
          <button className="text-button" onClick={onExport}>
            <ArrowDownToLine size={16} /> Export data
          </button>
        </div>
      </div>

      {/* Toolbar */}
      <div className="toolbar">
        <div className="search-box">
          <Search size={17} />
          <input
            placeholder="Search records..."
            value={query}
            onChange={(e) => setQuery(e.target.value)}
          />
        </div>
        <div className="filter-tabs">
          {(["all", "upcoming", "overdue"] as Filter[]).map((f) => (
            <button
              key={f}
              className={filter === f ? "selected" : ""}
              onClick={() => setFilter(f)}
            >
              {f[0].toUpperCase() + f.slice(1)}
              {f === "all" && <span>{subscriptions.length}</span>}
            </button>
          ))}
        </div>
        <div className="category-filter">
          <span>Category</span>
          <SelectField
            value={categoryFilter}
            onChange={setCategoryFilter}
            aria-label="Filter records by category"
            options={[
              { value: "all", label: "All categories" },
              ...categories.map((category) => ({
                value: category.id,
                label: category.name,
              })),
            ]}
            menuClassName="category-filter-menu"
          />
        </div>
      </div>

      {/* Records List */}
      <div className="subscription-list">
        {filtered.length === 0 ? (
          <div className="empty-state">
            <Search size={32} />
            <h3>No records found</h3>
            <p>Try a different search or add a new record.</p>
            <button className="secondary-button" onClick={onAdd}>
              <Plus size={16} /> Add record
            </button>
          </div>
        ) : (
          filtered.map((item) => (
            <SubscriptionRow
              key={item.id}
              item={item}
              categories={categories}
              onEdit={onEdit}
              onView={onView}
              onDelete={onDelete}
            />
          ))
        )}
      </div>

      <div className="footer-note">
        <Check size={15} /> All changes are saved locally on your device
      </div>
    </section>
  );
}
