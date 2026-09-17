import { CalendarDays, ChevronLeft, ChevronRight, Plus, X } from "lucide-react";
import React, { useState } from "react";
import type { Account, Subscription } from "../../types";
import SelectField from "../shared/SelectField";
import { formatDateOnly, formatDateTime } from "../../utils/date";

const MONTHS = Array.from({ length: 12 }, (_, index) =>
  new Intl.DateTimeFormat("en-US", { month: "long" }).format(new Date(2020, index, 1))
);

interface CalendarViewProps {
  subscriptions: Subscription[];
  accounts: Account[];
  onAdd: () => void;
  onSelect: (item: Subscription) => void;
  calendarDate: Date;
  setCalendarDate: (date: Date) => void;
}

export default function CalendarView({
  subscriptions,
  accounts,
  onAdd,
  onSelect,
  calendarDate,
  setCalendarDate,
}: CalendarViewProps) {
  const [selectedDate, setSelectedDate] = useState<string | null>(null);
  const year = calendarDate.getFullYear();
  const month = calendarDate.getMonth();
  const today = new Date();
  const todayYear = today.getFullYear();
  const todayMonth = today.getMonth();
  const todayDate = today.getDate();
  const isCurrentMonth = year === todayYear && month === todayMonth;
  const firstDay = new Date(year, month, 1).getDay();
  const daysInMonth = new Date(year, month + 1, 0).getDate();
  const cells = [
    ...Array(firstDay).fill(null),
    ...Array.from({ length: daysInMonth }, (_, i) => i + 1),
  ];
  const firstYear = Math.min(todayYear - 10, year);
  const lastYear = Math.max(todayYear + 10, year);
  const yearOptions = Array.from(
    { length: lastYear - firstYear + 1 },
    (_, index) => firstYear + index
  );
  const selectedDateRecords = selectedDate
    ? subscriptions.filter((subscription) => subscription.renewalDate.split("T")[0] === selectedDate)
    : [];
  const selectRecord = (item: Subscription) => {
    setSelectedDate(null);
    onSelect(item);
  };
  const reminderLabel = (item: Subscription) => {
    if (!item.reminder) return "No reminder";
    if (item.reminder.mode === "specific") {
      return `Reminder: ${formatDateTime(item.reminder.remindAt)}`;
    }
    if (item.reminder.offsetMonths) {
      return `Reminder: ${item.reminder.offsetMonths} month${item.reminder.offsetMonths === 1 ? "" : "s"} before`;
    }
    const minutes = item.reminder.offsetMinutes;
    const amount = minutes >= 1440 ? `${minutes / 1440} day${minutes === 1440 ? "" : "s"}`
      : minutes >= 60 ? `${minutes / 60} hour${minutes === 60 ? "" : "s"}`
        : `${minutes} minute${minutes === 1 ? "" : "s"}`;
    return `Reminder: ${amount} before`;
  };

  return (
    <section className="content">
      {/* Page Header */}
      <div className="page-heading">
        <div>
          <p className="eyebrow">Renewal &amp; expiry schedule</p>
          <h1>
            Calendar <span>✦</span>
          </h1>
          <p className="subheading">
            See which day each record renews or expires.
          </p>
        </div>
        <button className="primary-button" onClick={onAdd}>
          <Plus size={18} /> Add record
        </button>
      </div>

      {/* Calendar Card */}
      <div className="calendar-card">
        <div className="calendar-toolbar">
          <button
            className="secondary-button calendar-nav-button ui-tooltip"
            data-tooltip="Previous month"
            aria-label="Go to previous month"
            onClick={() => setCalendarDate(new Date(year, month - 1, 1))}
          >
            <ChevronLeft size={16} /> Previous
          </button>
          <div className="calendar-month-heading">
            <div className="calendar-title">
              <span className="calendar-title-icon"><CalendarDays size={17} /></span>
            </div>
            <div className="calendar-date-selectors" aria-label="Choose calendar month and year">
              <SelectField
                value={String(month)}
                aria-label="Choose calendar month"
                options={MONTHS.map((monthName, index) => ({
                  value: String(index),
                  label: monthName,
                }))}
                onChange={(value) => setCalendarDate(new Date(year, Number(value), 1))}
                menuClassName="calendar-picker-menu"
              />
              <SelectField
                value={String(year)}
                aria-label="Choose calendar year"
                options={yearOptions.map((optionYear) => ({
                  value: String(optionYear),
                  label: String(optionYear),
                }))}
                onChange={(value) => setCalendarDate(new Date(Number(value), month, 1))}
                menuClassName="calendar-picker-menu calendar-year-menu"
              />
            </div>
          </div>
          <div className="calendar-navigation">
            <button
              className="secondary-button calendar-today-button ui-tooltip"
              data-tooltip="Go to today"
              onClick={() => setCalendarDate(new Date(todayYear, todayMonth, 1))}
              disabled={isCurrentMonth}
            >
              Today
            </button>
            <button
              className="secondary-button calendar-nav-button ui-tooltip"
              data-tooltip="Next month"
              aria-label="Go to next month"
              onClick={() => setCalendarDate(new Date(year, month + 1, 1))}
            >
              Next <ChevronRight size={16} />
            </button>
          </div>
        </div>

        <div className="calendar-weekdays">
          {["Sun", "Mon", "Tue", "Wed", "Thu", "Fri", "Sat"].map((day) => (
            <span key={day}>{day}</span>
          ))}
        </div>

        <div className="calendar-grid">
          {cells.map((day, index) => {
            const date = day
              ? `${year}-${String(month + 1).padStart(2, "0")}-${String(day).padStart(2, "0")}`
              : "";
            const events = subscriptions.filter(
              (s) => s.renewalDate.split("T")[0] === date
            );

            return (
              <div
                className={`calendar-day ${day ? "" : "calendar-day-empty"} ${day && isCurrentMonth && day === todayDate ? "calendar-day-today" : ""
                  }`}
                aria-current={day && isCurrentMonth && day === todayDate ? "date" : undefined}
                  onClick={() => day && setSelectedDate(date)}
                  role={day ? "button" : undefined}
                  tabIndex={day ? 0 : undefined}
                  onKeyDown={(event) => {
                    if (day && (event.key === "Enter" || event.key === " ")) {
                      event.preventDefault();
                      setSelectedDate(date);
                    }
                  }}
                  key={`${date}-${index}`}
              >
                {day && (
                  <>
                    <strong>
                      {day}
                      {isCurrentMonth && day === todayDate && (
                        <span className="calendar-day-today-label">Today</span>
                      )}
                    </strong>
                    <div className="calendar-events">
                      {events.slice(0, 3).map((item) => {
                        const timePart = item.renewalDate.includes("T")
                          ? item.renewalDate.split("T")[1].slice(0, 5)
                          : "";
                        return (
                          <button
                            className={`calendar-event ${item.eventType} ui-tooltip`}
                            key={item.id}
                            data-tooltip={`${item.eventType === "expiry" ? "Expiry" : "Renewal"}: ${item.name}${timePart ? ` at ${timePart}` : ""
                              } · ${accounts.find((account) => account.id === item.accountId)?.email ?? "No account"} · ${reminderLabel(item)
                              }`}
                            onClick={(event) => {
                              event.stopPropagation();
                              selectRecord(item);
                            }}
                          >
                            <span className="calendar-event-content">
                              <b>{item.eventType === "expiry" ? "Expiry" : "Renewal"}</b>{" "}
                              {item.name}
                              {timePart && <span className="calendar-event-time">({timePart})</span>}
                            </span>
                          </button>
                        );
                      })}
                      {events.length > 3 && (
                        <span
                          className="calendar-more-events ui-tooltip"
                          data-tooltip={events
                            .slice(3)
                            .map((item) => `${item.eventType === "expiry" ? "Expiry" : "Renewal"}: ${item.name}`)
                            .join(" · ")}
                        >
                          +{events.length - 3} more
                        </span>
                      )}
                    </div>
                  </>
                )}
              </div>
            );
          })}
        </div>
      </div>
      {selectedDate && (
        <div
          className="modal-backdrop"
          onMouseDown={(event) => event.target === event.currentTarget && setSelectedDate(null)}
        >
          <section className="modal calendar-date-modal">
            <div className="modal-header">
              <div>
                <p className="eyebrow">Calendar date</p>
                <h2>{formatDateOnly(selectedDate)}</h2>
              </div>
              <button
                type="button"
                className="close-button"
                onClick={() => setSelectedDate(null)}
                aria-label="Close date records"
              >
                <X size={19} />
              </button>
            </div>
            <div className="calendar-date-records">
              {selectedDateRecords.length === 0 ? (
                <p className="field-empty">No records scheduled for this date.</p>
              ) : (
                selectedDateRecords.map((item) => (
                  <button
                    type="button"
                    className={`calendar-date-record ${item.eventType}`}
                    key={item.id}
                    onClick={() => selectRecord(item)}
                  >
                    <span>
                      <b>{item.eventType === "expiry" ? "Expiry" : "Renewal"}</b>
                      <strong>{item.name}</strong>
                      <small className="calendar-date-account">
                        {accounts.find((account) => account.id === item.accountId)?.email ?? "No account"}
                      </small>
                    </span>
                    <span className="calendar-date-meta">
                      <small>{formatDateTime(item.renewalDate)}</small>
                      <small>{reminderLabel(item)}</small>
                    </span>
                  </button>
                ))
              )}
            </div>
          </section>
        </div>
      )}
    </section>
  );
}
