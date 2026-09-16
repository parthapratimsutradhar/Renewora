import { CalendarDays, ChevronLeft, ChevronRight, Plus } from "lucide-react";
import React from "react";
import type { Subscription } from "../../types";
import SelectField from "../shared/SelectField";

const MONTHS = Array.from({ length: 12 }, (_, index) =>
  new Intl.DateTimeFormat("en-US", { month: "long" }).format(new Date(2020, index, 1))
);

interface CalendarViewProps {
  subscriptions: Subscription[];
  onAdd: () => void;
  onSelect: (item: Subscription) => void;
  calendarDate: Date;
  setCalendarDate: (date: Date) => void;
}

export default function CalendarView({
  subscriptions,
  onAdd,
  onSelect,
  calendarDate,
  setCalendarDate,
}: CalendarViewProps) {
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
            className="secondary-button calendar-nav-button"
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
              className="secondary-button calendar-today-button"
              onClick={() => setCalendarDate(new Date(todayYear, todayMonth, 1))}
              disabled={isCurrentMonth}
            >
              Today
            </button>
            <button
              className="secondary-button calendar-nav-button"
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
                className={`calendar-day ${day ? "" : "calendar-day-empty"} ${
                  day && isCurrentMonth && day === todayDate ? "calendar-day-today" : ""
                }`}
                aria-current={day && isCurrentMonth && day === todayDate ? "date" : undefined}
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
                    {events.map((item) => {
                      const timePart = item.renewalDate.includes("T")
                        ? item.renewalDate.split("T")[1].slice(0, 5)
                        : "";
                      return (
                        <button
                          className={`calendar-event ${item.eventType}`}
                          key={item.id}
                          title={`${item.eventType === "expiry" ? "Expiry" : "Renewal"}: ${item.name}${
                            timePart ? ` at ${timePart}` : ""
                          }`}
                          onClick={() => onSelect(item)}
                        >
                          <b>{item.eventType === "expiry" ? "Expiry" : "Renewal"}</b>{" "}
                          {item.name}
                          {timePart && <span className="calendar-event-time">({timePart})</span>}
                        </button>
                      );
                    })}
                  </>
                )}
              </div>
            );
          })}
        </div>
      </div>
    </section>
  );
}
