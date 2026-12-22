import { Eye, Mail, Pencil, Phone, Plus, Search, Trash2, UserRound, X } from "lucide-react";
import React, { useEffect, useState } from "react";
import type { Account, Category, Subscription } from "../../types";
import {
  filterAccounts as filterAccountsByCategoryAndSearch,
  getAccountUsage,
  getSelectedFilteredAccountIds,
  toggleAccountSelection,
  toggleAllAccountSelection,
} from "../../utils/accountFiltering";
import CustomCheckbox from "../shared/CustomCheckbox";
import SearchBox from "../shared/SearchBox";
import Pagination from "../shared/Pagination";
import SelectField from "../shared/SelectField";

const PAGE_SIZE = 10;

interface AccountManagementProps {
  accounts: Account[];
  categories: Category[];
  subscriptions: Subscription[];
  onAdd: () => void;
  onView: (account: Account) => void;
  onEdit: (account: Account) => void;
  onDelete: (account: Account) => void;
  onBulkDelete: (ids: string[]) => void;
}

const colors = ["violet", "blue", "orange", "green", "pink", "cyan"];
const colorFor = (name: string) => colors[(name.charCodeAt(0) || 0) % colors.length];

export default function AccountManagement({
  accounts,
  categories,
  subscriptions,
  onAdd,
  onView,
  onEdit,
  onDelete,
  onBulkDelete,
}: AccountManagementProps) {
  const [selectedIds, setSelectedIds] = useState<Set<string>>(new Set());
  const [currentPage, setCurrentPage] = useState(1);
  const [query, setQuery] = useState("");
  const [sortOrder, setSortOrder] = useState<"asc" | "desc">("asc");
  const [categoryFilter, setCategoryFilter] = useState("all");
  const [usageSort, setUsageSort] = useState<"used" | "unused" | "alpha">("used");
  const accountUsage = getAccountUsage(accounts, categories, subscriptions);
  const selectedCategory = categories.find((category) => category.id === categoryFilter);
  const isUsedInScope = (accountId: string) => {
    const usedCategories = accountUsage.get(accountId) ?? [];
    return categoryFilter === "all"
      ? usedCategories.length > 0
      : usedCategories.includes(selectedCategory?.name ?? categoryFilter);
  };
  const matchingAccounts = filterAccountsByCategoryAndSearch(
    accounts,
    categories,
    subscriptions,
    query,
    categoryFilter
  );
  const filteredAccounts = [...matchingAccounts].sort((a, b) => {
    if (usageSort !== "alpha") {
      const aUsed = isUsedInScope(a.id);
      const bUsed = isUsedInScope(b.id);
      if (aUsed !== bUsed) return usageSort === "used" ? (aUsed ? -1 : 1) : aUsed ? 1 : -1;
    }
    return sortOrder === "asc"
      ? a.email.localeCompare(b.email)
      : b.email.localeCompare(a.email);
  });
  const totalPages = Math.max(1, Math.ceil(filteredAccounts.length / PAGE_SIZE));
  const visibleAccounts = filteredAccounts.slice(
    (currentPage - 1) * PAGE_SIZE,
    currentPage * PAGE_SIZE
  );

  useEffect(() => {
    setCurrentPage(1);
  }, [query, sortOrder, categoryFilter, usageSort]);

  useEffect(() => {
    if (currentPage > totalPages) setCurrentPage(totalPages);
  }, [currentPage, totalPages]);

  const toggleSelect = (id: string) => {
    setSelectedIds((prev) => toggleAccountSelection(prev, id));
  };

  const areAllSelected =
    filteredAccounts.length > 0 &&
    filteredAccounts.every((acc) => selectedIds.has(acc.id));

  const toggleSelectAll = () => {
    setSelectedIds((prev) => toggleAllAccountSelection(prev, filteredAccounts));
  };

  const handleBulkDelete = () => {
    const selectedFilteredIds = getSelectedFilteredAccountIds(filteredAccounts, selectedIds);
    if (selectedFilteredIds.length === 0) return;
    onBulkDelete(selectedFilteredIds);
    setSelectedIds(new Set());
  };

  const updateQuery = (value: string) => {
    setQuery(value);
    setSelectedIds(new Set());
  };

  const updateCategoryFilter = (value: string) => {
    setCategoryFilter(value);
    setSelectedIds(new Set());
  };

  const hasActiveFilters =
    query.trim() !== "" ||
    categoryFilter !== "all" ||
    usageSort !== "used" ||
    sortOrder !== "asc";

  const clearFilters = () => {
    setQuery("");
    updateCategoryFilter("all");
    setUsageSort("used");
    setSortOrder("asc");
    setSelectedIds(new Set());
  };

  return (
    <section className="content">
      <div className="page-heading category-page-heading">
        <div>
          <p className="eyebrow">Manage your Gmail credentials</p>
          <h1>Accounts <span>✦</span></h1>
          <p className="subheading">Keep account details ready to use across your records.</p>
        </div>
        <button className="primary-button" onClick={onAdd}>
          <Plus size={18} /> Add account
        </button>
      </div>

      <div className="toolbar">
        <SearchBox
          id="account-search"
          name="account-search"
          value={query}
          onChange={updateQuery}
          placeholder="Search accounts..."
          aria-label="Search accounts"
        />
        <div className="toolbar-filter">
          <span className="toolbar-filter-label">Sort</span>
          <SelectField
            value={sortOrder}
            onChange={(value) => {
              if (value === "asc" || value === "desc") setSortOrder(value);
            }}
            aria-label="Sort accounts alphabetically"
            options={[
              { value: "asc", label: "A to Z" },
              { value: "desc", label: "Z to A" },
            ]}
            menuClassName="toolbar-filter-menu"
          />
        </div>
        <div className="toolbar-filter">
          <span className="toolbar-filter-label">Category</span>
          <SelectField
            value={categoryFilter}
            onChange={updateCategoryFilter}
            aria-label="Filter accounts by category"
            searchable={true}
            searchPlaceholder="Search category..."
            options={[
              { value: "all", label: "All categories" },
              ...categories
                .slice()
                .sort((a, b) => a.name.localeCompare(b.name))
                .map((category) => ({ value: category.id, label: category.name })),
            ]}
            menuClassName="toolbar-filter-menu"
          />
        </div>
        <div className="toolbar-filter">
          <span className="toolbar-filter-label">Usage</span>
          <SelectField
            value={usageSort}
            onChange={(value) => {
              if (value === "used" || value === "unused" || value === "alpha") {
                setUsageSort(value);
              }
            }}
            aria-label="Sort accounts by category usage"
            options={[
              { value: "used", label: "Used first" },
              { value: "unused", label: "Not used first" },
              { value: "alpha", label: "Alphabetical only" },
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
              <strong>{selectedIds.size}</strong> account{selectedIds.size === 1 ? "" : "s"} selected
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

      {/* Master Select Header */}
      {filteredAccounts.length > 0 && (
        <div className="list-selection-header">
          <label className="select-all-label">
            <CustomCheckbox
              checked={areAllSelected}
              onChange={toggleSelectAll}
              aria-label="Select all accounts"
            />
            <span>Select all ({filteredAccounts.length})</span>
          </label>
        </div>
      )}

      <div className="category-list">
        {accounts.length === 0 ? (
          <div className="empty-state">
            <UserRound size={32} />
            <h2>No accounts yet</h2>
            <p>Add a Gmail account, then select it when creating a record.</p>
            <button className="secondary-button" onClick={onAdd}>
              <Plus size={16} /> Add account
            </button>
          </div>
        ) : filteredAccounts.length === 0 ? (
          <div className="empty-state">
            <Search size={32} />
            <h2>No matching accounts</h2>
            <p>Try a different search term.</p>
          </div>
        ) : (
          visibleAccounts.map((account, index) => {
            const isSelected = selectedIds.has(account.id);
            const usedCategories = accountUsage.get(account.id) ?? [];
            const isUsedInSelectedScope = isUsedInScope(account.id);

            return (
              <article
                className={`category-row account-row ${isSelected ? "selected-row" : ""}`}
                key={account.id}
              >
                <div
                  className={`row-checkbox-container ${isSelected ? "checked" : ""} ${
                    selectedIds.size > 0 ? "selection-mode" : ""
                  }`}
                  onClick={(e) => e.stopPropagation()}
                >
                  <CustomCheckbox
                    checked={isSelected}
                    onChange={() => toggleSelect(account.id)}
                    aria-label={`Select ${account.email}`}
                  />
                </div>

                <span className="account-serial">
                  #{(currentPage - 1) * PAGE_SIZE + index + 1}
                </span>
                <div className="service-icon violet"><Mail size={18} /></div>
                <div className="category-info">
                  <strong>{account.email}</strong>
                  <span><Phone size={13} /> {account.phone || "No phone number"}</span>
                </div>
                <div className="category-fields">
                  {usedCategories.length ? usedCategories.map((category) => (
                    <span className={`category-badge-pill ${colorFor(category)}`} key={category}>
                      {category}
                    </span>
                  )) : <span className="account-unused">
                    {categoryFilter === "all" || isUsedInSelectedScope
                      ? "Not used in a record"
                      : `Not used in ${selectedCategory?.name ?? "this category"}`}
                  </span>}
                </div>
                <div className="row-actions">
                  <button onClick={() => onView(account)} aria-label={`View ${account.email}`} title="View account details">
                    <Eye size={15} />
                  </button>
                  <button onClick={() => onEdit(account)} aria-label={`Edit ${account.email}`} title="Edit account">
                    <Pencil size={15} />
                  </button>
                  <button onClick={() => onDelete(account)} aria-label={`Delete ${account.email}`} title="Delete account">
                    <Trash2 size={15} />
                  </button>
                </div>
              </article>
            );
          })
        )}
      </div>

      <Pagination
        currentPage={currentPage}
        totalItems={filteredAccounts.length}
        pageSize={PAGE_SIZE}
        onPageChange={setCurrentPage}
      />
    </section>
  );
}
