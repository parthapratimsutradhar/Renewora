import { ChevronDown, X } from "lucide-react";
import React, { useState } from "react";
import type { Category, EventType, Subscription } from "../../types";
import { emptySubscription } from "../../types";

interface SubscriptionModalProps {
  initial: Subscription | null;
  categories: Category[];
  onClose: () => void;
  onSave: (data: Subscription) => Promise<void>;
}

export default function SubscriptionModal({
  initial,
  categories,
  onClose,
  onSave,
}: SubscriptionModalProps) {
  const [form, setForm] = useState(() => {
    if (!initial) {
      const category = categories[0];
      return {
        ...emptySubscription,
        name: category?.name ?? "",
        category: category?.id ?? "",
        customFields:
          category?.customFields.map((f) => ({ ...f, value: "" })) ?? [],
      };
    }
    const matchingCategory = categories.find(
      (c) => c.id === initial.category || c.name === initial.category
    );
    const customFields = matchingCategory
      ? [
          ...matchingCategory.customFields.map((def) => {
            const existing = initial.customFields.find(
              (f) => f.id === def.id || f.label === def.label
            );
            return { id: def.id, label: def.label, value: existing?.value ?? "" };
          }),
          ...initial.customFields.filter(
            (f) =>
              !matchingCategory.customFields.some(
                (def) => def.id === f.id || def.label === f.label
              )
          ),
        ]
      : [...initial.customFields];
    return {
      ...initial,
      category: matchingCategory?.id ?? initial.category,
      customFields,
    };
  });

  const [saving, setSaving] = useState(false);
  const selectedCategory = categories.find((c) => c.id === form.category);
  const fieldsAreDefined = Boolean(selectedCategory);

  const selectCategory = (categoryId: string) => {
    const nextCategory = categories.find((c) => c.id === categoryId);
    setForm((current) => ({
      ...current,
      category: categoryId,
      name: nextCategory?.name ?? "",
      customFields: nextCategory
        ? nextCategory.customFields.map((def) => {
            const existing = current.customFields.find(
              (f) => f.id === def.id || f.label === def.label
            );
            return { id: def.id, label: def.label, value: existing?.value ?? "" };
          })
        : current.customFields,
    }));
  };

  const submit = async (event: React.FormEvent) => {
    event.preventDefault();
    if (!form.category || !form.renewalDate) return;
    setSaving(true);
    try {
      await onSave({
        ...form,
        name: selectedCategory?.name ?? form.name,
        id: initial?.id ?? crypto.randomUUID(),
        createdAt: initial?.createdAt ?? new Date().toISOString(),
        updatedAt: new Date().toISOString(),
      });
    } finally {
      setSaving(false);
    }
  };

  return (
    <div
      className="modal-backdrop"
      onMouseDown={(e) => e.target === e.currentTarget && onClose()}
    >
      <form className="modal" onSubmit={submit}>
        {/* Header */}
        <div className="modal-header">
          <div>
            <p className="eyebrow">
              {initial ? "Update details" : "New record"}
            </p>
            <h2>{initial ? "Edit record" : "Add a record"}</h2>
          </div>
          <button type="button" className="close-button" onClick={onClose}>
            <X size={19} />
          </button>
        </div>

        {/* Form Fields */}
        <div className="form-grid">
          <label>
            Category
            <span className="select-wrapper">
              <select
                required
                autoFocus
                value={form.category}
                onChange={(e) => selectCategory(e.target.value)}
              >
                <option value="">Select a category</option>
                {categories.map((c) => (
                  <option key={c.id} value={c.id}>
                    {c.name}
                  </option>
                ))}
              </select>
              <ChevronDown size={16} aria-hidden="true" />
            </span>
          </label>
          <label>
            Date
            <input
              required
              type="date"
              value={form.renewalDate}
              onChange={(e) =>
                setForm((cur) => ({ ...cur, renewalDate: e.target.value }))
              }
            />
          </label>
          <label>
            Event type
            <span className="select-wrapper">
              <select
                value={form.eventType}
                onChange={(e) =>
                  setForm((cur) => ({
                    ...cur,
                    eventType: e.target.value as EventType,
                  }))
                }
              >
                <option value="renewal">Renewal</option>
                <option value="expiry">Expiry</option>
              </select>
              <ChevronDown size={16} aria-hidden="true" />
            </span>
          </label>
        </div>

        {/* Custom Fields */}
        <div className="extra-header">
          <div>
            <h3>
              {selectedCategory
                ? `${selectedCategory.name} fields`
                : "Category fields"}
            </h3>
            <p>
              {fieldsAreDefined
                ? "Enter the details defined for this category."
                : "Choose a category to show its fields."}
            </p>
          </div>
        </div>

        {form.customFields.length === 0 ? (
          <p className="field-empty">
            {selectedCategory
              ? "No custom fields for this category."
              : "Select a category to continue."}
          </p>
        ) : (
          form.customFields.map((field) => (
            <div className="extra-row record-field" key={field.id}>
              <label>
                {field.label}
                <input
                  placeholder={`Enter ${field.label.toLowerCase()}`}
                  value={field.value}
                  onChange={(e) =>
                    setForm((cur) => ({
                      ...cur,
                      customFields: cur.customFields.map((f) =>
                        f.id === field.id ? { ...f, value: e.target.value } : f
                      ),
                    }))
                  }
                />
              </label>
            </div>
          ))
        )}

        {/* Actions */}
        <div className="modal-actions">
          <button
            type="button"
            className="secondary-button"
            onClick={onClose}
          >
            Cancel
          </button>
          <button
            className="primary-button"
            disabled={saving || !form.category}
          >
            {saving ? "Saving..." : initial ? "Save changes" : "Add record"}
          </button>
        </div>
      </form>
    </div>
  );
}
