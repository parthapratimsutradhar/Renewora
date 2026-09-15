import { ChevronLeft, ChevronRight, Plus } from "lucide-react";
import React from "react";
import type { Subscription } from "../../types";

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
  const firstDay = new Date(year, month, 1).getDay();
  const daysInMonth = new Date(year, month + 1, 0).getDate();
  const monthLabel = new Intl.DateTimeFormat("en-US", {
    month: "long",
    year: "numeric",
  }).format(calendarDate);
  const cells = [
    ...Array(firstDay).fill(null),
    ...Array.from({ length: daysInMonth }, (_, i) => i + 1),
  ];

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
            className="secondary-button"
            onClick={() => setCalendarDate(new Date(year, month - 1, 1))}
          >
            <ChevronLeft size={16} /> Previous
          </button>
          <h2>{monthLabel}</h2>
          <button
            className="secondary-button"
            onClick={() => setCalendarDate(new Date(year, month + 1, 1))}
          >
            Next <ChevronRight size={16} />
          </button>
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
            const events = subscriptions.filter((s) => s.renewalDate === date);

            return (
              <div
                className={`calendar-day ${day ? "" : "calendar-day-empty"}`}
                key={`${date}-${index}`}
              >
                {day && (
                  <>
                    <strong>{day}</strong>
                    {events.map((item) => (
                      <button
                        className={`calendar-event ${item.eventType}`}
                        key={item.id}
                        onClick={() => onSelect(item)}
                      >
                        <b>{item.eventType === "expiry" ? "Expiry" : "Renewal"}</b>{" "}
                        {item.name}
                      </button>
                    ))}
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
