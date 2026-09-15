import {
  CalendarDays,
  ChevronDown,
  ChevronLeft,
  ChevronRight,
  X,
} from "lucide-react";
import React, { useState } from "react";
import type { Category, EventType, Subscription } from "../../types";
import { emptySubscription } from "../../types";

interface SubscriptionModalProps {
  initial: Subscription | null;
  categories: Category[];
  onClose: () => void;
  onSave: (data: Subscription) => Promise<void>;
}

interface SelectFieldProps {
  value: string;
  placeholder?: string;
  options: { value: string; label: string }[];
  onChange: (value: string) => void;
  "aria-label": string;
}

interface DatePickerProps {
  value: string;
  onChange: (value: string) => void;
}

const toDateParts = (value: string) => {
  const [year, month, day] = value.split("-").map(Number);
  return year && month && day
    ? { year, month: month - 1, day }
    : { year: new Date().getFullYear(), month: new Date().getMonth(), day: 0 };
};

const formatDateValue = (value: string) =>
  value
    ? new Intl.DateTimeFormat("en-US", {
        month: "long",
        day: "numeric",
        year: "numeric",
      }).format(new Date(`${value}T12:00:00`))
    : "Select a date";

function DatePicker({ value, onChange }: DatePickerProps) {
  const initial = toDateParts(value);
  const [open, setOpen] = useState(false);
  const [visibleMonth, setVisibleMonth] = useState(
    new Date(initial.year, initial.month, 1)
  );
  const year = visibleMonth.getFullYear();
  const month = visibleMonth.getMonth();
  const firstDay = new Date(year, month, 1).getDay();
  const daysInMonth = new Date(year, month + 1, 0).getDate();
  const selected = toDateParts(value);
  const today = new Date();
  const isSameDate = (day: number, date: { year: number; month: number; day: number }) =>
    year === date.year && month === date.month && day === date.day;
  const cells = [
    ...Array(firstDay).fill(null),
    ...Array.from({ length: daysInMonth }, (_, index) => index + 1),
  ];

  const selectDate = (day: number) => {
    onChange(
      `${year}-${String(month + 1).padStart(2, "0")}-${String(day).padStart(2, "0")}`
    );
    setOpen(false);
  };

  const selectToday = () => {
    const todayValue = `${today.getFullYear()}-${String(today.getMonth() + 1).padStart(
      2,
      "0"
    )}-${String(today.getDate()).padStart(2, "0")}`;
    onChange(todayValue);
    setVisibleMonth(new Date(today.getFullYear(), today.getMonth(), 1));
    setOpen(false);
  };

  return (
    <div className="custom-date-picker">
      <button
        type="button"
        className={`custom-date-trigger ${!value ? "placeholder" : ""}`}
        aria-label="Renewal or expiry date"
        aria-haspopup="dialog"
        aria-expanded={open}
        onClick={() => setOpen((current) => !current)}
      >
        <span>{formatDateValue(value)}</span>
        <CalendarDays size={16} aria-hidden="true" />
      </button>
      {open && (
        <div className="custom-date-popover" role="dialog" aria-label="Choose date">
          <div className="custom-date-header">
            <button
              type="button"
              className="custom-date-nav"
              onClick={() => setVisibleMonth(new Date(year, month - 1, 1))}
              aria-label="Previous month"
            >
              <ChevronLeft size={16} />
            </button>
            <strong>
              {new Intl.DateTimeFormat("en-US", {
                month: "long",
                year: "numeric",
              }).format(visibleMonth)}
            </strong>
            <button
              type="button"
              className="custom-date-nav"
              onClick={() => setVisibleMonth(new Date(year, month + 1, 1))}
              aria-label="Next month"
            >
              <ChevronRight size={16} />
            </button>
          </div>
          <div className="custom-date-weekdays">
            {["Su", "Mo", "Tu", "We", "Th", "Fr", "Sa"].map((day) => (
              <span key={day}>{day}</span>
            ))}
          </div>
          <div className="custom-date-grid">
            {cells.map((day, index) =>
              day ? (
                <button
                  type="button"
                  className={`custom-date-day ${
                    isSameDate(day, selected) ? "selected" : ""
                  } ${
                    isSameDate(day, {
                      year: today.getFullYear(),
                      month: today.getMonth(),
                      day: today.getDate(),
                    })
                      ? "today"
                      : ""
                  }`}
                  key={`${year}-${month}-${day}`}
                  onClick={() => selectDate(day)}
                >
                  {day}
                </button>
              ) : (
                <span className="custom-date-day-empty" key={`empty-${index}`} />
              )
            )}
          </div>
          <button type="button" className="custom-date-today" onClick={selectToday}>
            Today
          </button>
        </div>
      )}
    </div>
  );
}

function SelectField({
  value,
  placeholder,
  options,
  onChange,
  "aria-label": ariaLabel,
}: SelectFieldProps) {
  const [open, setOpen] = useState(false);
  const selected = options.find((option) => option.value === value);

  return (
    <div className="custom-select">
      <button
        type="button"
        className={`custom-select-trigger ${!selected ? "placeholder" : ""}`}
        aria-label={ariaLabel}
        aria-haspopup="listbox"
        aria-expanded={open}
        onClick={() => setOpen((current) => !current)}
      >
        {selected?.label ?? placeholder}
        <ChevronDown size={16} aria-hidden="true" />
      </button>
      {open && (
        <div className="custom-select-menu" role="listbox" aria-label={ariaLabel}>
          {placeholder && (
            <button
              type="button"
              className={`custom-select-option ${!selected ? "selected" : ""}`}
              role="option"
              aria-selected={!selected}
              onClick={() => {
                onChange("");
                setOpen(false);
              }}
            >
              {placeholder}
            </button>
          )}
          {options.map((option) => (
            <button
              type="button"
              className={`custom-select-option ${
                option.value === value ? "selected" : ""
              }`}
              role="option"
              aria-selected={option.value === value}
              key={option.value}
              onClick={() => {
                onChange(option.value);
                setOpen(false);
              }}
            >
              {option.label}
            </button>
          ))}
        </div>
      )}
    </div>
  );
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
            <SelectField
              value={form.category}
              placeholder="Select a category"
              aria-label="Category"
              options={categories.map((category) => ({
                value: category.id,
                label: category.name,
              }))}
              onChange={selectCategory}
            />
          </label>
          <label>
            Date
            <DatePicker
              value={form.renewalDate}
              onChange={(value) =>
                setForm((cur) => ({ ...cur, renewalDate: value }))
              }
            />
          </label>
          <label>
            Event type
            <SelectField
              value={form.eventType}
              aria-label="Event type"
              options={[
                { value: "renewal", label: "Renewal" },
                { value: "expiry", label: "Expiry" },
              ]}
              onChange={(value) =>
                setForm((cur) => ({
                  ...cur,
                  eventType: value as EventType,
                }))
              }
            />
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
