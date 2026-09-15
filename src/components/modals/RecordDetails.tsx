import { X } from "lucide-react";
import React from "react";
import type { Category, Subscription } from "../../types";

interface RecordDetailsProps {
  item: Subscription;
  categories: Category[];
  onClose: () => void;
}

const formatDate = (date: string) =>
  new Intl.DateTimeFormat("en-US", { month: "short", day: "numeric", year: "numeric" })
    .format(new Date(`${date}T12:00:00`));

export default function RecordDetails({ item, categories, onClose }: RecordDetailsProps) {
  const categoryName =
    categories.find((c) => c.id === item.category)?.name ?? item.category;

  return (
    <div
      className="modal-backdrop"
      onMouseDown={(e) => e.target === e.currentTarget && onClose()}
    >
      <section className="modal details-modal">
        {/* Header */}
        <div className="modal-header">
          <div>
            <p className="eyebrow">Record details</p>
            <h2>{categoryName}</h2>
          </div>
          <button type="button" className="close-button" onClick={onClose}>
            <X size={19} />
          </button>
        </div>

        {/* Summary */}
        <div className="details-summary">
          <span>{item.eventType === "expiry" ? "Expiry" : "Renewal"}</span>
          <strong>{formatDate(item.renewalDate)}</strong>
        </div>

        {/* Fields */}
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

        {/* Actions */}
        <div className="modal-actions">
          <button
            type="button"
            className="secondary-button"
            onClick={onClose}
          >
            Close
          </button>
        </div>
      </section>
    </div>
  );
}
