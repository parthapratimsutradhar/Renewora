import { Eye, Pencil, Trash2 } from "lucide-react";
import React from "react";
import type { Category, Subscription } from "../../types";

interface SubscriptionRowProps {
  item: Subscription;
  categories: Category[];
  onEdit: (item: Subscription) => void;
  onView: (item: Subscription) => void;
  onDelete: (item: Subscription) => void;
}

const dateOnly = new Date().toISOString().slice(0, 10);

const formatDate = (date: string) =>
  new Intl.DateTimeFormat("en-US", { month: "short", day: "numeric", year: "numeric" })
    .format(new Date(`${date}T12:00:00`));

const daysUntil = (date: string) =>
  Math.ceil(
    (new Date(`${date}T12:00:00`).getTime() - new Date(`${dateOnly}T12:00:00`).getTime()) / 86400000
  );

const initials = (name: string) =>
  name.split(/\s+/).map((part) => part[0]).join("").slice(0, 2).toUpperCase();

const colors = ["violet", "blue", "orange", "green", "pink", "cyan"];

const colorFor = (name: string) =>
  colors[(name.charCodeAt(0) || 0) % colors.length];

export default function SubscriptionRow({ item, categories, onEdit, onView, onDelete }: SubscriptionRowProps) {
  const remaining = daysUntil(item.renewalDate);
  const urgency = remaining < 0 ? "overdue" : remaining <= 7 ? "soon" : "normal";
  const categoryName = categories.find((c) => c.id === item.category)?.name ?? item.category;
  const visibleFieldIds = item.visibleFieldIds ?? item.customFields.slice(0, 2).map((field) => field.id);
  const visibleFields = item.customFields.filter((field) => visibleFieldIds.includes(field.id)).slice(0, 2);

  return (
    <article className="subscription-row">
      <div className={`service-icon ${colorFor(categoryName)}`}>
        {initials(categoryName)}
      </div>

      <div className="service-info">
        <strong>{categoryName}</strong>
        <span>
          {item.customFields.length} field{item.customFields.length === 1 ? "" : "s"}
        </span>
      </div>

      <div className="platform-cell field-preview">
        {visibleFields.map((field) => (
          <span key={field.id}>
            <b>{field.label}:</b> {field.value || "—"}
          </span>
        ))}
      </div>

      <div className="renewal-cell">
        <span className={`status-dot ${urgency}`} />
        <div>
          <strong>
            {item.eventType === "expiry" ? "Expiry" : "Renewal"}
            {remaining < 0
              ? ` · ${Math.abs(remaining)}d overdue`
              : remaining === 0
                ? " · Today"
                : ` · in ${remaining}d`}
          </strong>
          <span>{formatDate(item.renewalDate)}</span>
        </div>
      </div>

      <div className="row-actions">
        <button onClick={() => onView(item)} aria-label={`View ${categoryName}`}>
          <Eye size={16} />
        </button>
        <button onClick={() => onEdit(item)} aria-label={`Edit ${categoryName}`}>
          <Pencil size={15} />
        </button>
        <button onClick={() => onDelete(item)} aria-label={`Delete ${categoryName}`}>
          <Trash2 size={15} />
        </button>
      </div>
    </article>
  );
}
