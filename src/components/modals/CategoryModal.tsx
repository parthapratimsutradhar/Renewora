import { Plus, Trash2, X } from "lucide-react";
import React, { useState } from "react";
import type { Category, CustomFieldDefinition } from "../../types";

interface CategoryModalProps {
  initial: Category | null;
  onClose: () => void;
  onSave: (data: Category) => Promise<void>;
}

export default function CategoryModal({
  initial,
  onClose,
  onSave,
}: CategoryModalProps) {
  const [name, setName] = useState(initial?.name ?? "");
  const [customFields, setCustomFields] = useState<CustomFieldDefinition[]>(
    () => initial?.customFields.map((f) => ({ ...f })) ?? []
  );
  const [saving, setSaving] = useState(false);
  const [nameError, setNameError] = useState("");

  const updateField = (id: string, label: string) =>
    setCustomFields((cur) =>
      cur.map((f) => (f.id === id ? { ...f, label } : f))
    );

  const submit = async (event: React.FormEvent) => {
    event.preventDefault();
    if (!name.trim()) {
      setNameError("Enter a category name to continue.");
      return;
    }
    setNameError("");
    setSaving(true);
    try {
      await onSave({
        id: initial?.id ?? "",
        name: name.trim(),
        customFields: customFields
          .filter((f) => f.label.trim())
          .map((f) => ({ ...f, label: f.label.trim() })),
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
              {initial ? "Update category" : "New category"}
            </p>
            <h2>{initial ? "Edit category" : "Create category"}</h2>
          </div>
          <button
            type="button"
            className="close-button"
            onClick={onClose}
            aria-label="Close category form"
          >
            <X size={19} />
          </button>
        </div>

        {/* Category Name */}
        <label>
          Category name
          <input
            autoFocus
            className={nameError ? "has-error" : ""}
            value={name}
            onChange={(e) => {
              setName(e.target.value);
              if (e.target.value.trim()) setNameError("");
            }}
            placeholder="e.g. Travel, Work, Insurance"
          />
          {nameError && <span className="field-error">{nameError}</span>}
        </label>

        {/* Custom Fields */}
        <div className="extra-header">
          <div>
            <h3>Custom field definitions</h3>
            <p>
              These fields will be shown whenever a record uses this category.
            </p>
          </div>
          <button
            type="button"
            className="small-button"
            onClick={() =>
              setCustomFields((cur) => [
                ...cur,
                { id: crypto.randomUUID(), label: "" },
              ])
            }
          >
            <Plus size={14} /> Add field
          </button>
        </div>

        <div className="category-custom-fields-scroll">
          {customFields.length === 0 ? (
            <p className="field-empty">No custom fields yet.</p>
          ) : (
            customFields.map((field) => (
              <div className="extra-row" key={field.id}>
                <input
                  aria-label="Field name"
                  placeholder="Field name"
                  value={field.label}
                  onChange={(e) => updateField(field.id, e.target.value)}
                />
                <button
                  type="button"
                  onClick={() =>
                    setCustomFields((cur) =>
                      cur.filter((f) => f.id !== field.id)
                    )
                  }
                  aria-label={`Remove ${field.label || "field"}`}
                >
                  <Trash2 size={15} />
                </button>
              </div>
            ))
          )}
        </div>

        {/* Actions */}
        <div className="modal-actions">
          <button
            type="button"
            className="secondary-button"
            onClick={onClose}
          >
            Cancel
          </button>
          <button className="primary-button" disabled={saving}>
            {saving
              ? "Saving..."
              : initial
                ? "Save changes"
                : "Create category"}
          </button>
        </div>
      </form>
    </div>
  );
}
