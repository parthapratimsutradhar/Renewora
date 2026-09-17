import { Check, Clock, X } from "lucide-react";
import React, { useEffect, useRef, useState } from "react";

interface CustomTimePickerProps {
  value: string; // "HH:mm" (24-hour format)
  onChange: (value: string) => void;
  placeholder?: string;
  "aria-label"?: string;
}

const parse24To12 = (value: string) => {
  if (!value || !value.includes(":")) {
    return { hour: 12, minute: "00", period: "PM" as "AM" | "PM" };
  }
  const [hStr, mStr] = value.split(":");
  let hour = parseInt(hStr, 10) || 0;
  const minute = (mStr || "00").slice(0, 2).padStart(2, "0");
  const period: "AM" | "PM" = hour >= 12 ? "PM" : "AM";
  if (hour === 0) hour = 12;
  else if (hour > 12) hour -= 12;
  return { hour, minute, period };
};

const format12To24 = (hour: number, minute: string, period: "AM" | "PM") => {
  let h = hour;
  if (period === "AM" && h === 12) h = 0;
  else if (period === "PM" && h < 12) h += 12;
  return `${String(h).padStart(2, "0")}:${minute.padStart(2, "0")}`;
};

const formatDisplayTime = (value: string) => {
  if (!value) return "";
  const { hour, minute, period } = parse24To12(value);
  return `${hour}:${minute} ${period}`;
};

const normalizeMinute = (value: string) => {
  const numeric = Number.parseInt(value, 10);
  if (!Number.isFinite(numeric)) return "00";
  return String(Math.min(59, Math.max(0, numeric))).padStart(2, "0");
};

const MINUTES = ["00", "05", "10", "15", "20", "25", "30", "35", "40", "45", "50", "55"];
const HOURS = [1, 2, 3, 4, 5, 6, 7, 8, 9, 10, 11, 12];
const PRESETS = [
  { label: "9:00 AM", value: "09:00" },
  { label: "12:00 PM", value: "12:00" },
  { label: "3:00 PM", value: "15:00" },
  { label: "6:00 PM", value: "18:00" },
  { label: "11:59 PM", value: "23:59" },
];

export default function CustomTimePicker({
  value,
  onChange,
  placeholder = "Select time (Optional)",
  "aria-label": ariaLabel = "Choose time",
}: CustomTimePickerProps) {
  const [open, setOpen] = useState(false);
  const containerRef = useRef<HTMLDivElement>(null);

  const initial = parse24To12(value);
  const [selectedHour, setSelectedHour] = useState(initial.hour);
  const [selectedMinute, setSelectedMinute] = useState(initial.minute);
  const [selectedPeriod, setSelectedPeriod] = useState<"AM" | "PM">(initial.period);

  useEffect(() => {
    if (value) {
      const parsed = parse24To12(value);
      setSelectedHour(parsed.hour);
      setSelectedMinute(parsed.minute);
      setSelectedPeriod(parsed.period);
    }
  }, [value]);

  useEffect(() => {
    if (!open) return;
    const handleOutsideClick = (e: MouseEvent) => {
      if (!containerRef.current?.contains(e.target as Node)) {
        setOpen(false);
      }
    };
    document.addEventListener("mousedown", handleOutsideClick);
    return () => document.removeEventListener("mousedown", handleOutsideClick);
  }, [open]);

  const applyTime = (h = selectedHour, m = selectedMinute, p = selectedPeriod) => {
    const time24 = format12To24(h, m, p);
    onChange(time24);
  };

  const clearTime = (e?: React.MouseEvent) => {
    e?.stopPropagation();
    onChange("");
    setOpen(false);
  };

  return (
    <div className="custom-time-picker-root" ref={containerRef}>
      <div
        className={`custom-time-trigger ${!value ? "placeholder" : ""}`}
        onClick={() => setOpen((prev) => !prev)}
        role="button"
        tabIndex={0}
        aria-label={ariaLabel}
        aria-haspopup="dialog"
        aria-expanded={open}
        onKeyDown={(e) => {
          if (e.key === "Enter" || e.key === " ") {
            e.preventDefault();
            setOpen((prev) => !prev);
          }
        }}
      >
        <Clock size={16} className="time-trigger-icon" />
        <span>{value ? formatDisplayTime(value) : placeholder}</span>
        {value && (
          <button
            type="button"
            className="time-trigger-clear"
            onClick={clearTime}
            title="Clear time"
          >
            <X size={14} />
          </button>
        )}
      </div>

      {open && (
        <div className="custom-time-popover" role="dialog" aria-label="Time picker">
          {/* Quick Presets */}
          <div className="time-presets">
            {PRESETS.map((preset) => (
              <button
                key={preset.value}
                type="button"
                className={`time-preset-btn ${value === preset.value ? "active" : ""}`}
                onClick={() => {
                  onChange(preset.value);
                  setOpen(false);
                }}
              >
                {preset.label}
              </button>
            ))}
          </div>

          <div className="time-columns-container">
            {/* Hours */}
            <div className="time-column">
              <span className="time-column-header">Hour</span>
              <div className="time-column-list">
                {HOURS.map((h) => (
                  <button
                    type="button"
                    key={h}
                    className={`time-unit-btn ${selectedHour === h ? "selected" : ""}`}
                    onClick={() => {
                      setSelectedHour(h);
                      applyTime(h, selectedMinute, selectedPeriod);
                    }}
                  >
                    {h}
                  </button>
                ))}
              </div>
            </div>

            {/* Minutes */}
            <div className="time-column">
              <span className="time-column-header">Minute</span>
              <input
                className="time-minute-input"
                type="text"
                inputMode="numeric"
                maxLength={2}
                value={selectedMinute}
                aria-label="Custom minute"
                onChange={(event) => {
                  const digits = event.target.value.replace(/\D/g, "").slice(0, 2);
                  setSelectedMinute(digits);
                  if (digits.length === 2 && Number(digits) <= 59) {
                    applyTime(selectedHour, digits, selectedPeriod);
                  }
                }}
                onBlur={() => {
                  const minute = normalizeMinute(selectedMinute);
                  setSelectedMinute(minute);
                  applyTime(selectedHour, minute, selectedPeriod);
                }}
                onKeyDown={(event) => {
                  if (event.key === "Enter") {
                    event.preventDefault();
                    const minute = normalizeMinute(selectedMinute);
                    setSelectedMinute(minute);
                    applyTime(selectedHour, minute, selectedPeriod);
                  }
                }}
              />
              <div className="time-column-list">
                {MINUTES.map((m) => (
                  <button
                    type="button"
                    key={m}
                    className={`time-unit-btn ${selectedMinute === m ? "selected" : ""}`}
                    onClick={() => {
                      setSelectedMinute(m);
                      applyTime(selectedHour, m, selectedPeriod);
                    }}
                  >
                    {m}
                  </button>
                ))}
              </div>
            </div>

            {/* Period AM / PM */}
            <div className="time-column period-column">
              <span className="time-column-header">Period</span>
              <div className="time-period-group">
                <button
                  type="button"
                  className={`time-period-btn ${selectedPeriod === "AM" ? "selected" : ""}`}
                  onClick={() => {
                    setSelectedPeriod("AM");
                    applyTime(selectedHour, selectedMinute, "AM");
                  }}
                >
                  AM
                </button>
                <button
                  type="button"
                  className={`time-period-btn ${selectedPeriod === "PM" ? "selected" : ""}`}
                  onClick={() => {
                    setSelectedPeriod("PM");
                    applyTime(selectedHour, selectedMinute, "PM");
                  }}
                >
                  PM
                </button>
              </div>
            </div>
          </div>

          {/* Footer Actions */}
          <div className="time-popover-footer">
            <button type="button" className="time-footer-btn clear" onClick={clearTime}>
              Clear
            </button>
            <button
              type="button"
              className="time-footer-btn done"
              onClick={() => {
                applyTime();
                setOpen(false);
              }}
            >
              <Check size={14} /> Done
            </button>
          </div>
        </div>
      )}
    </div>
  );
}
