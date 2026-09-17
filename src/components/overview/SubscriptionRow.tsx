import { Eye, Mail, Pencil, Trash2 } from "lucide-react";
import React from "react";
import type { Account, Category, Subscription } from "../../types";
import { daysUntil, formatDateTime, formatRelativeRenewal } from "../../utils/date";
import CustomCheckbox from "../shared/CustomCheckbox";

interface SubscriptionRowProps {
  item: Subscription;
  categories: Category[];
  accounts: Account[];
  serialNumber: number;
  isSelected: boolean;
  isAnySelected?: boolean;
  onToggleSelect: (id: string) => void;
  onEdit: (item: Subscription) => void;
  onView: (item: Subscription) => void;
  onDelete: (item: Subscription) => void;
  onViewAccount?: (account: Account) => void;
}

const initials = (name: string) =>
  name.split(/\s+/).map((part) => part[0]).join("").slice(0, 2).toUpperCase();

const colors = ["violet", "blue", "orange", "green", "pink", "cyan"];

const colorFor = (name: string) =>
  colors[(name.charCodeAt(0) || 0) % colors.length];

export default function SubscriptionRow({
  item,
  categories,
  accounts,
  serialNumber,
  isSelected,
  isAnySelected = false,
  onToggleSelect,
  onEdit,
  onView,
  onDelete,
  onViewAccount,
}: SubscriptionRowProps) {
  const remaining = daysUntil(item.renewalDate);
  const urgency = remaining < 0 ? "overdue" : remaining <= 7 ? "soon" : "normal";
  const categoryName = categories.find((c) => c.id === item.category)?.name ?? item.category;
  const visibleFieldIds = item.visibleFieldIds;
  const configuredFields = visibleFieldIds?.length
    ? item.customFields.filter((field) => visibleFieldIds.includes(field.id))
    : undefined;
  const visibleFields =
    visibleFieldIds?.length === 0
      ? []
      : (configuredFields?.length ? configuredFields : item.customFields).slice(0, 2);
  const relativeFormatted = formatRelativeRenewal(remaining);
  const linkedAccount = accounts.find((a) => a.id === item.accountId);

  return (
    <article className={`subscription-row ${isSelected ? "selected-row" : ""}`}>
      <div
        className={`row-checkbox-container ${isSelected ? "checked" : ""} ${
          isAnySelected ? "selection-mode" : ""
        }`}
        onClick={(e) => e.stopPropagation()}
      >
        <CustomCheckbox
          checked={isSelected}
          onChange={() => onToggleSelect(item.id)}
          aria-label={`Select ${categoryName} record`}
        />
      </div>

      <span className="record-serial">#{serialNumber}</span>

      <div className={`service-icon ${colorFor(categoryName)}`}>
        {initials(categoryName)}
      </div>

      <div className="service-info">
        <strong>{categoryName}</strong>
        <div className="service-info-meta">
          <span>
            {item.customFields.length} field{item.customFields.length === 1 ? "" : "s"}
          </span>
          {linkedAccount ? (
            <button
              type="button"
              className="row-account-link"
              onClick={(e) => {
                e.stopPropagation();
                onViewAccount?.(linkedAccount);
              }}
              title={`Linked account: ${linkedAccount.email} (Click to view)`}
            >
              <Mail size={12} />
              <span>{linkedAccount.email}</span>
            </button>
          ) : (
            <span className="row-account-unlinked">No account</span>
          )}
        </div>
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
            {item.eventType === "expiry" ? "Expiry" : "Renewal"} · {relativeFormatted}
          </strong>
          <span>{formatDateTime(item.renewalDate)}</span>
        </div>
      </div>

      <div className="row-actions">
        <button onClick={() => onView(item)} aria-label={`View ${categoryName}`} title="View details">
          <Eye size={16} />
        </button>
        <button onClick={() => onEdit(item)} aria-label={`Edit ${categoryName}`} title="Edit record">
          <Pencil size={15} />
        </button>
        <button onClick={() => onDelete(item)} aria-label={`Delete ${categoryName}`} title="Delete record">
          <Trash2 size={15} />
        </button>
      </div>
    </article>
  );
}
