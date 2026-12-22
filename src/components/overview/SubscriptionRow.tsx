import { Bell, Eye, Mail, Pencil, Trash2 } from "lucide-react";
import React from "react";
import type { Account, Category, Subscription } from "../../types";
import { resolveCategoryName } from "../../utils/category";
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
  const categoryName = resolveCategoryName(categories, item.category) || "Uncategorized";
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
  const reminderLabel = item.reminder
    ? item.reminder.mode === "specific"
      ? formatDateTime(item.reminder.remindAt)
      : item.reminder.offsetMonths
        ? `${item.reminder.offsetMonths} mo before`
        : item.reminder.offsetMinutes >= 1440
          ? `${item.reminder.offsetMinutes / 1440}d before`
          : item.reminder.offsetMinutes >= 60
            ? `${item.reminder.offsetMinutes / 60}h before`
            : `${item.reminder.offsetMinutes}m before`
    : "Not set";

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
              className="row-account-link ui-tooltip"
              onClick={(e) => {
                e.stopPropagation();
                onViewAccount?.(linkedAccount);
              }}
              data-tooltip={`Linked account: ${linkedAccount.email} (Click to view)`}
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
          <span
            className="field-preview-item ui-tooltip"
            data-tooltip={`${field.label}: ${field.value || "—"}`}
            key={field.id}
          >
            <span className="field-preview-text">
              <b>{field.label}:</b> {field.value || "—"}
            </span>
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

      <div
        className={`reminder-cell ${item.reminder ? "" : "reminder-empty"}`}
        data-tooltip={reminderLabel}
      >
        <Bell size={14} aria-hidden="true" />
        <span className="reminder-label">{reminderLabel}</span>
      </div>

      <div className="row-actions">
        <button className="ui-tooltip" data-tooltip="View details" onClick={() => onView(item)} aria-label={`View ${categoryName}`}>
          <Eye size={16} />
        </button>
        <button className="ui-tooltip" data-tooltip="Edit record" onClick={() => onEdit(item)} aria-label={`Edit ${categoryName}`}>
          <Pencil size={15} />
        </button>
        <button className="ui-tooltip ui-tooltip-edge" data-tooltip="Delete record" onClick={() => onDelete(item)} aria-label={`Delete ${categoryName}`}>
          <Trash2 size={15} />
        </button>
      </div>
    </article>
  );
}
