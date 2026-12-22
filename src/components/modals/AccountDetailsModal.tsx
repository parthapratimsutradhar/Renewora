import { Check, Copy, Eye, EyeOff, Mail, Pencil, Phone, Shield, X } from "lucide-react";
import React, { useState } from "react";
import type { Account, Category, Subscription } from "../../types";
import { resolveCategoryName } from "../../utils/category";

interface AccountDetailsModalProps {
  account: Account;
  categories: Category[];
  subscriptions: Subscription[];
  onClose: () => void;
  onEdit: (account: Account) => void;
}

export default function AccountDetailsModal({
  account,
  categories,
  subscriptions,
  onClose,
  onEdit,
}: AccountDetailsModalProps) {
  const [showPassword, setShowPassword] = useState(false);
  const [copiedField, setCopiedField] = useState<string | null>(null);

  const copyToClipboard = (text: string, fieldName: string) => {
    navigator.clipboard.writeText(text);
    setCopiedField(fieldName);
    setTimeout(() => setCopiedField(null), 2000);
  };

  const accountRecords = subscriptions.filter((s) => s.accountId === account.id);

  const formatDate = (isoStr?: string) => {
    if (!isoStr) return "—";
    try {
      return new Intl.DateTimeFormat("en-US", {
        dateStyle: "medium",
        timeStyle: "short",
      }).format(new Date(isoStr));
    } catch {
      return isoStr;
    }
  };

  return (
    <div
      className="modal-backdrop"
      onMouseDown={(e) => e.target === e.currentTarget && onClose()}
    >
      <section className="modal details-modal account-details-modal" role="dialog" aria-modal="true">
        {/* Header */}
        <div className="modal-header">
          <div>
            <p className="eyebrow">Gmail Account Details</p>
            <h2>{account.email}</h2>
          </div>
          <button type="button" className="close-button" onClick={onClose} aria-label="Close">
            <X size={19} />
          </button>
        </div>

        {/* Credentials Card */}
        <div className="account-details-card">
          <div className="account-details-row">
            <div className="account-details-icon">
              <Mail size={16} />
            </div>
            <div className="account-details-field">
              <span>Email address</span>
              <strong>{account.email}</strong>
            </div>
            <button
              type="button"
              className="copy-button"
              onClick={() => copyToClipboard(account.email, "email")}
              title="Copy email"
            >
              {copiedField === "email" ? <Check size={15} color="#10b981" /> : <Copy size={15} />}
            </button>
          </div>

          <div className="account-details-row">
            <div className="account-details-icon">
              <Phone size={16} />
            </div>
            <div className="account-details-field">
              <span>Phone number</span>
              <strong>{account.phone || "No phone number added"}</strong>
            </div>
            {account.phone ? (
              <button
                type="button"
                className="copy-button"
                onClick={() => copyToClipboard(account.phone, "phone")}
                title="Copy phone"
              >
                {copiedField === "phone" ? <Check size={15} color="#10b981" /> : <Copy size={15} />}
              </button>
            ) : null}
          </div>

          <div className="account-details-row">
            <div className="account-details-icon">
              <Shield size={16} />
            </div>
            <div className="account-details-field">
              <span>Password</span>
              <strong>
                {account.password
                  ? showPassword
                    ? account.password
                    : "••••••••••••"
                  : "No password saved"}
              </strong>
            </div>
            {account.password ? (
              <div className="account-row-button-group">
                <button
                  type="button"
                  className="copy-button"
                  onClick={() => setShowPassword((prev) => !prev)}
                  title={showPassword ? "Hide password" : "Show password"}
                >
                  {showPassword ? <EyeOff size={15} /> : <Eye size={15} />}
                </button>
                <button
                  type="button"
                  className="copy-button"
                  onClick={() => copyToClipboard(account.password!, "password")}
                  title="Copy password"
                >
                  {copiedField === "password" ? <Check size={15} color="#10b981" /> : <Copy size={15} />}
                </button>
              </div>
            ) : null}
          </div>
        </div>

        {/* Linked Records Section */}
        <div className="account-details-usage">
          <h3>
            Associated Records <span>({accountRecords.length})</span>
          </h3>
          {accountRecords.length === 0 ? (
            <p className="field-empty">This account is not assigned to any records yet.</p>
          ) : (
            <div className="account-records-list">
              {accountRecords.map((record) => {
                const categoryLabel = resolveCategoryName(categories, record.category) || "Uncategorized";
                return (
                  <div className="account-record-item" key={record.id}>
                    <div className="account-record-info">
                      <span className="account-record-category-badge">
                        {categoryLabel}
                      </span>
                      <strong>{record.name}</strong>
                    </div>
                    <span className="account-record-date">
                      {record.eventType === "expiry" ? "Expires" : "Renews"}: {record.renewalDate}
                    </span>
                  </div>
                );
              })}
            </div>
          )}
        </div>

        {/* Timestamps */}
        <div className="account-details-meta">
          <span>Added: {formatDate(account.createdAt)}</span>
          {account.updatedAt && <span>Updated: {formatDate(account.updatedAt)}</span>}
        </div>

        {/* Actions */}
        <div className="modal-actions">
          <button type="button" className="secondary-button" onClick={onClose}>
            Close
          </button>
          <button
            type="button"
            className="primary-button"
            onClick={() => {
              onClose();
              onEdit(account);
            }}
          >
            <Pencil size={15} /> Edit account
          </button>
        </div>
      </section>
    </div>
  );
}
