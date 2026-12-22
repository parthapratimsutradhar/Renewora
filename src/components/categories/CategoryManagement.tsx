import { FolderCog, Pencil, Plus, Search, Trash2, X } from "lucide-react";
import React, { useEffect, useState } from "react";
import type { Category } from "../../types";
import CustomCheckbox from "../shared/CustomCheckbox";
import SearchBox from "../shared/SearchBox";
import Pagination from "../shared/Pagination";
import SelectField from "../shared/SelectField";

const PAGE_SIZE = 10;

interface CategoryManagementProps {
  categories: Category[];
  onAdd: () => void;
  onEdit: (category: Category) => void;
  onDelete: (category: Category) => void;
  onBulkDelete: (ids: string[]) => void;
}

const initials = (name: string) =>
  name.split(/\s+/).map((part) => part[0]).join("").slice(0, 2).toUpperCase();

const colors = ["violet", "blue", "orange", "green", "pink", "cyan"];
const colorFor = (name: string) => colors[(name.charCodeAt(0) || 0) % colors.length];

export default function CategoryManagement({
  categories,
  onAdd,
  onEdit,
  onDelete,
  onBulkDelete,
}: CategoryManagementProps) {
  const [selectedIds, setSelectedIds] = useState<Set<string>>(new Set());
  const [currentPage, setCurrentPage] = useState(1);
  const [query, setQuery] = useState("");
  const [sortOrder, setSortOrder] = useState<"asc" | "desc">("asc");
  const normalizedQuery = query.trim().toLowerCase();
  const matchingCategories = normalizedQuery
    ? categories.filter((category) =>
        [category.name, ...category.customFields.map((field) => field.label)]
          .join(" ")
          .toLowerCase()
          .includes(normalizedQuery)
      )
    : categories;
  const filteredCategories = [...matchingCategories].sort((a, b) =>
    sortOrder === "asc"
      ? a.name.localeCompare(b.name)
      : b.name.localeCompare(a.name)
  );
  const totalPages = Math.max(1, Math.ceil(filteredCategories.length / PAGE_SIZE));
  const visibleCategories = filteredCategories.slice(
    (currentPage - 1) * PAGE_SIZE,
    currentPage * PAGE_SIZE
  );

  useEffect(() => {
    setCurrentPage(1);
  }, [query, sortOrder]);

  useEffect(() => {
    if (currentPage > totalPages) setCurrentPage(totalPages);
  }, [currentPage, totalPages]);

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

  const areAllSelected =
    filteredCategories.length > 0 &&
    filteredCategories.every((cat) => selectedIds.has(cat.id));

  const toggleSelectAll = () => {
    if (areAllSelected) {
      setSelectedIds(new Set());
    } else {
      setSelectedIds(new Set(filteredCategories.map((c) => c.id)));
    }
  };

  const handleBulkDelete = () => {
    if (selectedIds.size === 0) return;
    onBulkDelete(Array.from(selectedIds));
    setSelectedIds(new Set());
  };

  const hasActiveFilters = query.trim() !== "" || sortOrder !== "asc";

  const clearFilters = () => {
    setQuery("");
    setSortOrder("asc");
  };

  return (
    <section className="content">
      {/* Page Header */}
      <div className="page-heading category-page-heading">
        <div>
          <p className="eyebrow">Organize your records</p>
          <h1>
            Categories <span>✦</span>
          </h1>
          <p className="subheading">
            Create categories and define fields that appear on their records.
          </p>
        </div>
        <button className="primary-button" onClick={onAdd}>
          <Plus size={18} /> Add category
        </button>
      </div>

      <div className="toolbar">
        <SearchBox
          id="category-search"
          name="category-search"
          value={query}
          onChange={setQuery}
          placeholder="Search categories..."
          aria-label="Search categories"
        />
        <div className="toolbar-filter">
          <span className="toolbar-filter-label">Sort</span>
          <SelectField
            value={sortOrder}
            onChange={(value) => {
              if (value === "asc" || value === "desc") setSortOrder(value);
            }}
            aria-label="Sort categories alphabetically"
            options={[
              { value: "asc", label: "A to Z" },
              { value: "desc", label: "Z to A" },
            ]}
            menuClassName="toolbar-filter-menu"
          />
        </div>
      </div>

      {/* Bulk Action Bar */}
      {selectedIds.size > 0 && (
        <div className="bulk-action-bar">
          <div className="bulk-action-left">
            <span className="bulk-action-count">
              <strong>{selectedIds.size}</strong> categor{selectedIds.size === 1 ? "y" : "ies"} selected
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
      {filteredCategories.length > 0 && (
        <div className="list-selection-header">
          <label className="select-all-label">
            <CustomCheckbox
              checked={areAllSelected}
              onChange={toggleSelectAll}
              aria-label="Select all categories"
            />
            <span>Select all ({filteredCategories.length})</span>
          </label>
        </div>
      )}

      {/* Category List */}
      <div className="category-list">
        {categories.length === 0 ? (
          <div className="empty-state">
            <FolderCog size={32} />
            <h2>No categories yet</h2>
            <p>Create a category to add structured fields to your records.</p>
            <button className="secondary-button" onClick={onAdd}>
              <Plus size={16} /> Add category
            </button>
          </div>
        ) : filteredCategories.length === 0 ? (
          <div className="empty-state">
            <Search size={32} />
            <h2>No matching categories</h2>
            <p>Try a different search term.</p>
          </div>
        ) : (
          visibleCategories.map((category, index) => {
            const isSelected = selectedIds.has(category.id);
            return (
              <article
                className={`category-row ${isSelected ? "selected-row" : ""}`}
                key={category.id}
              >
                <div
                  className={`row-checkbox-container ${isSelected ? "checked" : ""} ${
                    selectedIds.size > 0 ? "selection-mode" : ""
                  }`}
                  onClick={(e) => e.stopPropagation()}
                >
                  <CustomCheckbox
                    checked={isSelected}
                    onChange={() => toggleSelect(category.id)}
                    aria-label={`Select ${category.name} category`}
                  />
                </div>

                <span className="account-serial">
                  #{(currentPage - 1) * PAGE_SIZE + index + 1}
                </span>

                <div className={`service-icon ${colorFor(category.name)}`}>
                  {initials(category.name)}
                </div>

                <div className="category-info">
                  <strong>{category.name}</strong>
                  <span>
                    {category.customFields.length} custom field
                    {category.customFields.length === 1 ? "" : "s"}
                  </span>
                </div>

                <div className="category-fields">
                  {category.customFields.map((field) => (
                    <span key={field.id}>{field.label}</span>
                  ))}
                </div>

                <div className="row-actions">
                  <button
                    onClick={() => onEdit(category)}
                    aria-label={`Edit ${category.name}`}
                    title="Edit category"
                  >
                    <Pencil size={15} />
                  </button>
                  <button
                    onClick={() => onDelete(category)}
                    aria-label={`Delete ${category.name}`}
                    title="Delete category"
                  >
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
        totalItems={filteredCategories.length}
        pageSize={PAGE_SIZE}
        onPageChange={setCurrentPage}
      />
    </section>
  );
}
