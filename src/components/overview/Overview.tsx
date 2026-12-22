import { Archive, CalendarDays, Check, Plus, Search, Trash2, X } from "lucide-react";
import React, { useEffect, useState } from "react";
import type { Account, Category, Filter, Subscription } from "../../types";
import StatCard from "./StatCard";
import SubscriptionRow from "./SubscriptionRow";
import SearchBox from "../shared/SearchBox";
import SelectField from "../shared/SelectField";
import CustomCheckbox from "../shared/CustomCheckbox";
import Pagination from "../shared/Pagination";

const PAGE_SIZE = 10;

interface OverviewProps {
  categories: Category[];
  accounts: Account[];
  subscriptions: Subscription[];
  filtered: Subscription[];
  query: string;
  setQuery: (value: string) => void;
  filter: Filter;
  setFilter: (value: Filter) => void;
  categoryFilter: string;
  setCategoryFilter: (value: string) => void;
  accountFilter: string;
  setAccountFilter: (value: string) => void;
  upcoming: Subscription[];
  overdue: Subscription[];
  onAdd: () => void;
  onEdit: (item: Subscription) => void;
  onView: (item: Subscription) => void;
  onDelete: (item: Subscription) => void;
  onBulkDelete: (ids: string[]) => void;
  onViewAccount?: (account: Account) => void;
}

export default function Overview({
  categories,
  accounts,
  subscriptions,
  filtered,
  query,
  setQuery,
  filter,
  setFilter,
  categoryFilter,
  setCategoryFilter,
  accountFilter,
  setAccountFilter,
  upcoming,
  overdue,
  onAdd,
  onEdit,
  onView,
  onDelete,
  onBulkDelete,
  onViewAccount,
}: OverviewProps) {
  const [selectedIds, setSelectedIds] = useState<Set<string>>(new Set());
  const [currentPage, setCurrentPage] = useState(1);
  const totalPages = Math.max(1, Math.ceil(filtered.length / PAGE_SIZE));
  const visibleItems = filtered.slice(
    (currentPage - 1) * PAGE_SIZE,
    currentPage * PAGE_SIZE
  );

  useEffect(() => {
    setCurrentPage(1);
  }, [query, filter, categoryFilter, accountFilter]);

  useEffect(() => {
    if (currentPage > totalPages) setCurrentPage(totalPages);
  }, [currentPage, totalPages]);

  const today = new Intl.DateTimeFormat("en-US", {
    weekday: "long",
    month: "long",
    day: "numeric",
    year: "numeric",
  }).format(new Date());
  const toggleSelect = (id: string) => {
    setSelectedIds((prev) => {
      const next = new Set(prev);
      if (next.has(id)) {
        next.delete(id);
      } else {
        next.add(id);
      }
      return next;
    });
  };

  const areAllFilteredSelected =
    filtered.length > 0 && filtered.every((item) => selectedIds.has(item.id));

  const toggleSelectAll = () => {
    if (areAllFilteredSelected) {
      setSelectedIds(new Set());
    } else {
      setSelectedIds(new Set(filtered.map((item) => item.id)));
    }
  };

  const handleBulkDelete = () => {
    if (selectedIds.size === 0) return;
    onBulkDelete(Array.from(selectedIds));
    setSelectedIds(new Set());
  };

  const hasActiveFilters =
    query.trim() !== "" ||
    filter !== "all" ||
    categoryFilter !== "all" ||
    accountFilter !== "all";

  const clearFilters = () => {
    setQuery("");
    setFilter("all");
    setCategoryFilter("all");
    setAccountFilter("all");
  };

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
      </div>

      {/* Toolbar */}
      <div className="toolbar">
        <SearchBox
          id="record-search"
          name="record-search"
          value={query}
          onChange={setQuery}
          placeholder="Search records..."
          aria-label="Search records"
        />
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
        <div className="toolbar-filter">
          <span className="toolbar-filter-label">Category</span>
          <SelectField
            value={categoryFilter}
            onChange={setCategoryFilter}
            aria-label="Filter records by category"
            searchable={true}
            searchPlaceholder="Search category..."
            options={[
              { value: "all", label: "All categories" },
              ...categories.map((category) => ({
                value: category.id,
                label: category.name,
              })),
            ]}
            menuClassName="toolbar-filter-menu"
          />
        </div>
        <div className="toolbar-filter account-filter-wrap">
          <span className="toolbar-filter-label">Account</span>
          <SelectField
            value={accountFilter}
            onChange={setAccountFilter}
            aria-label="Filter records by account"
            searchable={true}
            searchPlaceholder="Search account..."
            options={[
              { value: "all", label: "All accounts" },
              { value: "unlinked", label: "No account linked" },
              ...accounts.map((account) => ({
                value: account.id,
                label: account.email,
              })),
            ]}
            menuClassName="toolbar-filter-menu"
          />
        </div>
        {hasActiveFilters ? (
          <button type="button" className="clear-filters-btn" onClick={clearFilters}>
            <X size={14} /> Clear filters
          </button>
        ) : null}
      </div>

      {/* Bulk Action Bar */}
      {selectedIds.size > 0 && (
        <div className="bulk-action-bar">
          <div className="bulk-action-left">
            <span className="bulk-action-count">
              <strong>{selectedIds.size}</strong> record{selectedIds.size === 1 ? "" : "s"} selected
            </span>
            <button
              type="button"
              className="bulk-deselect-btn"
              onClick={() => setSelectedIds(new Set())}
            >
              <X size={14} /> Clear selection
            </button>
          </div>
          <button
            type="button"
            className="bulk-delete-btn"
            onClick={handleBulkDelete}
          >
            <Trash2 size={16} /> Delete selected ({selectedIds.size})
          </button>
        </div>
      )}

      {/* List Header with Master Select */}
      {filtered.length > 0 && (
        <div className="list-selection-header">
          <label className="select-all-label">
            <CustomCheckbox
              checked={areAllFilteredSelected}
              onChange={toggleSelectAll}
              aria-label="Select all records"
            />
            <span>Select all ({filtered.length})</span>
          </label>
        </div>
      )}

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
          visibleItems.map((item, index) => (
            <SubscriptionRow
              key={item.id}
              item={item}
              categories={categories}
              accounts={accounts}
              serialNumber={(currentPage - 1) * PAGE_SIZE + index + 1}
              isSelected={selectedIds.has(item.id)}
              isAnySelected={selectedIds.size > 0}
              onToggleSelect={toggleSelect}
              onEdit={onEdit}
              onView={onView}
              onDelete={onDelete}
              onViewAccount={onViewAccount}
            />
          ))
        )}
      </div>

      <Pagination
        currentPage={currentPage}
        totalItems={filtered.length}
        pageSize={PAGE_SIZE}
        onPageChange={setCurrentPage}
      />

      <div className="footer-note">
        <Check size={15} /> All changes are saved locally on your device
      </div>
    </section>
  );
}
