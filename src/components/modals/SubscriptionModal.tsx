import { X } from "lucide-react";
import React, { useMemo, useState } from "react";
import type { Account, Category, EventType, Subscription, SubscriptionReminder } from "../../types";
import { emptySubscription } from "../../types";
import CustomDatePicker from "../shared/CustomDatePicker";
import CustomTimePicker from "../shared/CustomTimePicker";
import SelectField from "../shared/SelectField";
import { combineDateAndTime, parseDateAndTime } from "../../utils/date";

interface SubscriptionModalProps {
  initial: Subscription | null;
  categories: Category[];
  accounts: Account[];
  subscriptions: Subscription[];
  onClose: () => void;
  onSave: (data: Subscription) => Promise<void>;
}

export default function SubscriptionModal({
  initial,
  categories,
  accounts,
  subscriptions,
  onClose,
  onSave,
}: SubscriptionModalProps) {
  const parsedInitial = parseDateAndTime(initial?.renewalDate ?? "");
  const [datePart, setDatePart] = useState(parsedInitial.date);
  const [timePart, setTimePart] = useState(parsedInitial.time);
  const initialReminder = initial?.reminder;
  const [reminderPreset, setReminderPreset] = useState(
    initialReminder?.mode === "specific"
      ? "specific"
      : initialReminder?.offsetMonths === 1
      ? "1month"
      : initialReminder?.offsetMinutes === 60
      ? "1h"
      : initialReminder?.offsetMinutes === 720
      ? "12h"
      : initialReminder?.offsetMinutes === 1440
      ? "1day"
      : initialReminder?.offsetMinutes === 2880
      ? "2day"
      : initialReminder?.offsetMinutes === 10080
      ? "1week"
      : "none"
  );
  const parsedReminder = initialReminder?.mode === "specific"
    ? parseDateAndTime(initialReminder.remindAt)
    : { date: "", time: "" };
  const [reminderDate, setReminderDate] = useState(parsedReminder.date);
  const [reminderTime, setReminderTime] = useState(parsedReminder.time);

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
  const [errors, setErrors] = useState<{
    category?: string;
    accountId?: string;
    renewalDate?: string;
  }>({});

  const selectedCategory = categories.find((c) => c.id === form.category);
  const fieldsAreDefined = Boolean(selectedCategory);

  // An account can only be associated with one record per category
  const usedAccountIdsForCategory = useMemo(() => {
    if (!form.category) return new Set<string>();
    return new Set(
      subscriptions
        .filter(
          (s) =>
            s.id !== initial?.id &&
            (s.category === form.category ||
              (selectedCategory && s.category === selectedCategory.name)) &&
            Boolean(s.accountId)
        )
        .map((s) => s.accountId!)
    );
  }, [form.category, initial?.id, selectedCategory, subscriptions]);

  const accountOptions = useMemo(() => {
    return accounts
      .map((account) => {
        const isUsed = usedAccountIdsForCategory.has(account.id);
        return {
          value: account.id,
          label: isUsed ? `${account.email} (In use for this category)` : account.email,
          sublabel: isUsed
            ? "Account already assigned to a record in this category"
            : undefined,
          disabled: isUsed,
          isUsed,
        };
      })
      .sort((a, b) => {
        if (a.isUsed !== b.isUsed) return a.isUsed ? 1 : -1;
        return a.label.localeCompare(b.label);
      })
      .map(({ isUsed: _isUsed, ...option }) => option);
  }, [accounts, usedAccountIdsForCategory]);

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
    setErrors((current) => ({
      ...current,
      category: undefined,
      accountId: undefined,
    }));
  };

  const handleDateChange = (newDate: string) => {
    setDatePart(newDate);
    setForm((cur) => ({
      ...cur,
      renewalDate: combineDateAndTime(newDate, timePart),
    }));
    setErrors((current) => ({ ...current, renewalDate: undefined }));
  };

  const handleTimeChange = (newTime: string) => {
    setTimePart(newTime);
    setForm((cur) => ({
      ...cur,
      renewalDate: combineDateAndTime(datePart, newTime),
    }));
  };

  const setReminder = (preset: string, date = reminderDate, time = reminderTime) => {
    setReminderPreset(preset);
    let reminder: SubscriptionReminder | undefined;
    const offsets: Record<string, SubscriptionReminder> = {
      "1h": { mode: "offset", offsetMinutes: 60 },
      "12h": { mode: "offset", offsetMinutes: 720 },
      "1day": { mode: "offset", offsetMinutes: 1440 },
      "2day": { mode: "offset", offsetMinutes: 2880 },
      "1week": { mode: "offset", offsetMinutes: 10080 },
      "1month": { mode: "offset", offsetMinutes: 0, offsetMonths: 1 },
    };
    if (preset === "specific" && date) {
      reminder = { mode: "specific", remindAt: combineDateAndTime(date, time) };
    } else if (offsets[preset]) {
      reminder = offsets[preset];
    }
    setForm((current) => ({ ...current, reminder }));
  };

  const submit = async (event: React.FormEvent) => {
    event.preventDefault();
    const isAccountDuplicate =
      form.accountId && usedAccountIdsForCategory.has(form.accountId);

    const nextErrors = {
      category: form.category ? undefined : "Choose a category to continue.",
      accountId: !form.accountId
        ? "Choose an account to continue."
        : isAccountDuplicate
        ? "This account already has a record for this category."
        : undefined,
      renewalDate: datePart ? undefined : "Choose a date to continue.",
    };
    setErrors(nextErrors);
    if (nextErrors.category || nextErrors.accountId || nextErrors.renewalDate) return;

    setSaving(true);
    try {
      const fullRenewalDate = combineDateAndTime(datePart, timePart);
      await onSave({
        ...form,
        renewalDate: fullRenewalDate,
        name: selectedCategory?.name ?? form.name,
        id: initial?.id ?? crypto.randomUUID(),
        createdAt: initial?.createdAt ?? new Date().toISOString(),
        updatedAt: new Date().toISOString(),
      });
    } catch (err) {
      setErrors((current) => ({
        ...current,
        accountId:
          err instanceof Error && /unique/i.test(err.message)
            ? "This account already has a record for this category."
            : current.accountId,
      }));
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
          <button
            type="button"
            className="close-button"
            onClick={onClose}
            aria-label="Close record form"
          >
            <X size={19} />
          </button>
        </div>

        {/* Form Fields */}
        <div className="form-grid">
          <div className="form-field">
            Account
            <SelectField
              value={form.accountId ?? ""}
              placeholder="Select an account"
              aria-label="Account"
              options={accountOptions}
              searchable={true}
              searchPlaceholder="Search account email..."
              menuClassName="account-select-menu"
              onChange={(value) => {
                setForm((cur) => ({ ...cur, accountId: value }));
                setErrors((current) => ({
                  ...current,
                  accountId: usedAccountIdsForCategory.has(value)
                    ? "This account already has a record for this category."
                    : undefined,
                }));
              }}
              error={errors.accountId}
            />
          </div>

          <div className="form-field">
            Category
            <SelectField
              value={form.category}
              placeholder="Select a category"
              aria-label="Category"
              searchable={true}
              searchPlaceholder="Search category..."
              options={categories.map((category) => ({
                value: category.id,
                label: category.name,
              }))}
              onChange={selectCategory}
              menuClassName="category-select-menu"
              error={errors.category}
            />
          </div>

          <div className="form-field">
            Date
            <CustomDatePicker
              value={datePart}
              onChange={handleDateChange}
              error={errors.renewalDate}
            />
          </div>

          <div className="form-field">
            Time (Optional)
            <CustomTimePicker
              value={timePart}
              onChange={handleTimeChange}
              placeholder="Select time (Optional)"
              aria-label="Renewal or expiry time"
            />
          </div>

          <div className="form-field">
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
          </div>

          <div className="form-field reminder-field">
            Remind me
            <SelectField
              value={reminderPreset}
              aria-label="Reminder time"
              options={[
                { value: "none", label: "No reminder" },
                { value: "1h", label: "1 hour before" },
                { value: "12h", label: "12 hours before" },
                { value: "1day", label: "1 day before" },
                { value: "2day", label: "2 days before" },
                { value: "1week", label: "1 week before" },
                { value: "1month", label: "1 month before" },
                { value: "specific", label: "Specific day and time" },
              ]}
              onChange={(value) => setReminder(value)}
              menuClassName="category-select-menu"
            />
            {reminderPreset === "specific" && (
              <div className="reminder-specific-fields">
                <CustomDatePicker
                  value={reminderDate}
                  onChange={(value) => {
                    setReminderDate(value);
                    setReminder("specific", value, reminderTime);
                  }}
                  aria-label="Reminder date"
                  placeholder="Select reminder date"
                />
                <CustomTimePicker
                  value={reminderTime}
                  onChange={(value) => {
                    setReminderTime(value);
                    setReminder("specific", reminderDate, value);
                  }}
                  aria-label="Reminder time"
                  placeholder="Select reminder time"
                />
              </div>
            )}
          </div>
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

        <div className="record-fields-scroll">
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
