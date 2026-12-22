import { Bell, Check, Mail, Tag, X } from "lucide-react";
import React, { useState } from "react";
import type { Account, Category, Subscription } from "../../types";
import { resolveCategoryName } from "../../utils/category";
import { daysUntil, formatDateTime, formatRelativeRenewal } from "../../utils/date";

interface RecordDetailsProps {
  item: Subscription;
  categories: Category[];
  accounts: Account[];
  onClose: () => void;
  onSave: (item: Subscription) => Promise<void>;
}

export default function RecordDetails({
  item,
  categories,
  accounts,
  onClose,
  onSave,
}: RecordDetailsProps) {
  const categoryName = resolveCategoryName(categories, item.category) || "Uncategorized";
  const linkedAccount = accounts.find((account) => account.id === item.accountId);
  const [visibleFieldIds, setVisibleFieldIds] = useState(() => {
    const fieldIds = new Set(item.customFields.map((field) => field.id));
    if (item.visibleFieldIds?.length === 0) return [];
    const configuredIds = item.visibleFieldIds?.filter((id) => fieldIds.has(id)) ?? [];
    return (configuredIds.length > 0
      ? configuredIds
      : item.customFields.slice(0, 2).map((field) => field.id)
    ).slice(0, 2);
  });
  const [saving, setSaving] = useState(false);
  const toggleField = (fieldId: string) => {
    setVisibleFieldIds((current) =>
      current.includes(fieldId)
        ? current.filter((id) => id !== fieldId)
        : current.length < 2
          ? [...current, fieldId]
          : current
    );
  };
  const saveFieldVisibility = async () => {
    setSaving(true);
    try {
      await onSave({ ...item, visibleFieldIds });
      onClose();
    } finally {
      setSaving(false);
    }
  };

  const remaining = daysUntil(item.renewalDate);
  const eventLabel = item.eventType === "expiry" ? "expiry" : "renewal";
  const reminderDetails = item.reminder
    ? item.reminder.mode === "specific"
      ? `At ${formatDateTime(item.reminder.remindAt)}`
      : item.reminder.offsetMonths
        ? `${item.reminder.offsetMonths} month${item.reminder.offsetMonths === 1 ? "" : "s"} before ${eventLabel}`
        : `${item.reminder.offsetMinutes >= 1440
          ? `${item.reminder.offsetMinutes / 1440} day${item.reminder.offsetMinutes === 1440 ? "" : "s"}`
          : item.reminder.offsetMinutes >= 60
            ? `${item.reminder.offsetMinutes / 60} hour${item.reminder.offsetMinutes === 60 ? "" : "s"}`
            : `${item.reminder.offsetMinutes} minute${item.reminder.offsetMinutes === 1 ? "" : "s"}`
        } before ${eventLabel}`
    : "Not set";

  return (
    <div
      className="modal-backdrop"
      onMouseDown={(e) => e.target === e.currentTarget && onClose()}
    >
      <section
        className="modal details-modal"
        role="dialog"
        aria-modal="true"
        aria-labelledby="record-details-title"
      >
        {/* Header */}
        <div className="modal-header">
          <div>
            <p className="eyebrow">Record details</p>
            <h2 id="record-details-title">{item.name || "Untitled record"}</h2>
            <p className="details-category">
              {item.eventType === "expiry" ? "Expiry record" : "Renewal record"}
            </p>
          </div>
          <button
            type="button"
            className="close-button"
            onClick={onClose}
            aria-label="Close record details"
          >
            <X size={19} />
          </button>
        </div>

        <div className={`details-summary ${remaining < 0 ? "overdue" : remaining <= 7 ? "soon" : ""}`}>
          <div className="details-summary-status">
            <span className={`status-dot ${remaining < 0 ? "overdue" : remaining <= 7 ? "soon" : ""}`} />
            <span>
              {item.eventType === "expiry" ? "Expires" : "Renews"}{" "}
              {formatRelativeRenewal(remaining)}
            </span>
          </div>
          <strong>{formatDateTime(item.renewalDate)}</strong>
        </div>

        <div className="details-record-meta">
          <div>
            <Tag size={15} aria-hidden="true" />
            <span>Category</span>
            <strong>{categoryName}</strong>
          </div>
          <div>
            <Mail size={15} aria-hidden="true" />
            <span>Linked account</span>
            <strong>{linkedAccount?.email ?? "No account linked"}</strong>
          </div>
        </div>

        <div className="details-reminder">
          <Bell size={16} aria-hidden="true" />
          <div>
            <span>Reminder</span>
            <strong>{reminderDetails}</strong>
          </div>
        </div>

        <div className="details-section-heading">
          <h3>Custom fields</h3>
          <span>{item.customFields.length}</span>
        </div>
        <div className="details-fields-scroll">
          <div className="details-fields">
            {item.customFields.length === 0 ? (
              <p className="field-empty">No custom fields recorded.</p>
            ) : (
              item.customFields.map((field) => (
                <div key={field.id}>
                  <span>{field.label}</span>
                  <strong>{field.value || "—"}</strong>
                </div>
              ))
            )}
          </div>
        </div>

        <div className="details-row-settings">
          <div>
            <h3>Fields shown in record list</h3>
            <p>Choose up to two fields to show in the record list.</p>
          </div>
          <div className="details-field-options">
            {item.customFields.length === 0 ? (
              <span className="field-empty">No custom fields to show.</span>
            ) : (
              item.customFields.map((field) => {
                const selected = visibleFieldIds.includes(field.id);
                const unavailable = !selected && visibleFieldIds.length >= 2;
                return (
                  <label
                    className={`details-field-option ${selected ? "selected" : ""} ${
                      unavailable ? "unavailable" : ""
                    }`}
                    key={field.id}
                  >
                    <input
                      type="checkbox"
                      checked={selected}
                      onChange={() => toggleField(field.id)}
                      disabled={!selected && visibleFieldIds.length >= 2}
                    />
                    <span>{field.label}</span>
                    {selected && <Check size={14} aria-hidden="true" />}
                  </label>
                );
              })
            )}
          </div>
        </div>

        {/* Actions */}
        <div className="modal-actions">
          <button
            type="button"
            className="secondary-button"
            onClick={onClose}
          >
            Close
          </button>
          <button type="button" className="primary-button" onClick={saveFieldVisibility} disabled={saving}>
            {saving ? "Saving..." : "Save list fields"}
          </button>
        </div>
      </section>
    </div>
  );
}
