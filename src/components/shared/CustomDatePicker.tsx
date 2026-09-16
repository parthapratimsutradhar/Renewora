import {
  CalendarDays,
  ChevronDown,
  ChevronLeft,
  ChevronRight,
} from "lucide-react";
import React, { useEffect, useMemo, useRef, useState } from "react";
import { formatDateOnly } from "../../utils/date";

interface CustomDatePickerProps {
  value: string; // "YYYY-MM-DD"
  onChange: (value: string) => void;
  error?: string;
  placeholder?: string;
  "aria-label"?: string;
}

const MONTHS = [
  "January",
  "February",
  "March",
  "April",
  "May",
  "June",
  "July",
  "August",
  "September",
  "October",
  "November",
  "December",
];

const toDateParts = (value: string) => {
  const dateOnly = value.split("T")[0];
  const [year, month, day] = dateOnly.split("-").map(Number);
  return year && month && day
    ? { year, month: month - 1, day }
    : { year: new Date().getFullYear(), month: new Date().getMonth(), day: 0 };
};

export default function CustomDatePicker({
  value,
  onChange,
  error,
  placeholder = "Select a date",
  "aria-label": ariaLabel = "Choose date",
}: CustomDatePickerProps) {
  const initial = toDateParts(value);
  const [open, setOpen] = useState(false);
  const [monthMenuOpen, setMonthMenuOpen] = useState(false);
  const [yearMenuOpen, setYearMenuOpen] = useState(false);

  const pickerRef = useRef<HTMLDivElement>(null);
  const yearListRef = useRef<HTMLDivElement>(null);

  const [visibleMonth, setVisibleMonth] = useState(
    new Date(initial.year, initial.month, 1)
  );

  const year = visibleMonth.getFullYear();
  const month = visibleMonth.getMonth();
  const firstDay = new Date(year, month, 1).getDay();
  const daysInMonth = new Date(year, month + 1, 0).getDate();
  const selected = toDateParts(value);
  const today = new Date();

  const isSameDate = (day: number, date: { year: number; month: number; day: number }) =>
    year === date.year && month === date.month && day === date.day;

  const cells = [
    ...Array(firstDay).fill(null),
    ...Array.from({ length: daysInMonth }, (_, index) => index + 1),
  ];

  const currentYear = new Date().getFullYear();
  const years = useMemo(() => {
    const list: number[] = [];
    for (let y = currentYear - 10; y <= currentYear + 20; y++) {
      list.push(y);
    }
    return list;
  }, [currentYear]);

  useEffect(() => {
    if (!open) {
      setMonthMenuOpen(false);
      setYearMenuOpen(false);
      return;
    }
    const closeOnOutsideClick = (event: MouseEvent) => {
      if (!pickerRef.current?.contains(event.target as Node)) {
        setOpen(false);
        setMonthMenuOpen(false);
        setYearMenuOpen(false);
      }
    };
    document.addEventListener("mousedown", closeOnOutsideClick);
    return () => document.removeEventListener("mousedown", closeOnOutsideClick);
  }, [open]);

  useEffect(() => {
    if (yearMenuOpen && yearListRef.current) {
      const activeYearBtn = yearListRef.current.querySelector(".selected-year-item");
      if (activeYearBtn) {
        (activeYearBtn as HTMLElement).scrollIntoView({ block: "center" });
      }
    }
  }, [yearMenuOpen]);

  const selectDate = (day: number) => {
    onChange(
      `${year}-${String(month + 1).padStart(2, "0")}-${String(day).padStart(2, "0")}`
    );
    setOpen(false);
  };

  const selectToday = () => {
    const todayValue = `${today.getFullYear()}-${String(today.getMonth() + 1).padStart(
      2,
      "0"
    )}-${String(today.getDate()).padStart(2, "0")}`;
    onChange(todayValue);
    setVisibleMonth(new Date(today.getFullYear(), today.getMonth(), 1));
    setOpen(false);
  };

  return (
    <div className="custom-date-picker" ref={pickerRef}>
      <button
        type="button"
        className={`custom-date-trigger ${!value ? "placeholder" : ""} ${
          error ? "has-error" : ""
        }`}
        aria-label={ariaLabel}
        aria-haspopup="dialog"
        aria-expanded={open}
        onClick={() => setOpen((current) => !current)}
      >
        <span>{value ? formatDateOnly(value) : placeholder}</span>
        <CalendarDays size={16} aria-hidden="true" />
      </button>

      {open && (
        <div className="custom-date-popover" role="dialog" aria-label="Choose date">
          {/* Header Navigation */}
          <div className="custom-date-header">
            <button
              type="button"
              className="custom-date-nav"
              onClick={() => {
                setVisibleMonth(new Date(year, month - 1, 1));
                setMonthMenuOpen(false);
                setYearMenuOpen(false);
              }}
              aria-label="Previous month"
            >
              <ChevronLeft size={16} />
            </button>

            {/* Custom Month & Year Trigger Buttons */}
            <div className="custom-date-selector-group">
              <div className="custom-dropdown-container">
                <button
                  type="button"
                  className={`custom-picker-dropdown-trigger ${monthMenuOpen ? "active" : ""}`}
                  onClick={() => {
                    setMonthMenuOpen((prev) => !prev);
                    setYearMenuOpen(false);
                  }}
                  aria-label="Change month"
                >
                  <span>{MONTHS[month]}</span>
                  <ChevronDown size={14} />
                </button>

                {monthMenuOpen && (
                  <div className="custom-picker-menu month-menu">
                    <div className="month-grid">
                      {MONTHS.map((mName, mIdx) => (
                        <button
                          type="button"
                          key={mName}
                          className={`picker-menu-item ${mIdx === month ? "selected" : ""}`}
                          onClick={() => {
                            setVisibleMonth(new Date(year, mIdx, 1));
                            setMonthMenuOpen(false);
                          }}
                        >
                          {mName}
                        </button>
                      ))}
                    </div>
                  </div>
                )}
              </div>

              <div className="custom-dropdown-container">
                <button
                  type="button"
                  className={`custom-picker-dropdown-trigger ${yearMenuOpen ? "active" : ""}`}
                  onClick={() => {
                    setYearMenuOpen((prev) => !prev);
                    setMonthMenuOpen(false);
                  }}
                  aria-label="Change year"
                >
                  <span>{year}</span>
                  <ChevronDown size={14} />
                </button>

                {yearMenuOpen && (
                  <div className="custom-picker-menu year-menu" ref={yearListRef}>
                    <div className="year-list">
                      {years.map((y) => (
                        <button
                          type="button"
                          key={y}
                          className={`picker-menu-item ${
                            y === year ? "selected selected-year-item" : ""
                          }`}
                          onClick={() => {
                            setVisibleMonth(new Date(y, month, 1));
                            setYearMenuOpen(false);
                          }}
                        >
                          {y}
                        </button>
                      ))}
                    </div>
                  </div>
                )}
              </div>
            </div>

            <button
              type="button"
              className="custom-date-nav"
              onClick={() => {
                setVisibleMonth(new Date(year, month + 1, 1));
                setMonthMenuOpen(false);
                setYearMenuOpen(false);
              }}
              aria-label="Next month"
            >
              <ChevronRight size={16} />
            </button>
          </div>

          {/* Weekday labels */}
          <div className="custom-date-weekdays">
            {["Su", "Mo", "Tu", "We", "Th", "Fr", "Sa"].map((day) => (
              <span key={day}>{day}</span>
            ))}
          </div>

          {/* Days Grid */}
          <div className="custom-date-grid">
            {cells.map((day, index) =>
              day ? (
                <button
                  type="button"
                  className={`custom-date-day ${
                    isSameDate(day, selected) ? "selected" : ""
                  } ${
                    isSameDate(day, {
                      year: today.getFullYear(),
                      month: today.getMonth(),
                      day: today.getDate(),
                    })
                      ? "today"
                      : ""
                  }`}
                  key={`${year}-${month}-${day}`}
                  onClick={() => selectDate(day)}
                >
                  {day}
                </button>
              ) : (
                <span className="custom-date-day-empty" key={`empty-${index}`} />
              )
            )}
          </div>

          <button type="button" className="custom-date-today" onClick={selectToday}>
            Today
          </button>
        </div>
      )}
      {error && <span className="field-error">{error}</span>}
    </div>
  );
}
