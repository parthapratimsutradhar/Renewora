import { ChevronDown } from "lucide-react";
import React, { useEffect, useRef, useState } from "react";

interface SelectFieldProps {
  value: string;
  placeholder?: string;
  options: { value: string; label: string }[];
  onChange: (value: string) => void;
  "aria-label": string;
  error?: string;
  menuClassName?: string;
}

export default function SelectField({
  value,
  placeholder,
  options,
  onChange,
  "aria-label": ariaLabel,
  error,
  menuClassName,
}: SelectFieldProps) {
  const [open, setOpen] = useState(false);
  const selectRef = useRef<HTMLDivElement>(null);
  const selected = options.find((option) => option.value === value);

  useEffect(() => {
    if (!open) return;
    const closeOnOutsideClick = (event: MouseEvent) => {
      if (!selectRef.current?.contains(event.target as Node)) setOpen(false);
    };
    document.addEventListener("mousedown", closeOnOutsideClick);
    return () => document.removeEventListener("mousedown", closeOnOutsideClick);
  }, [open]);

  return (
    <div className="custom-select" ref={selectRef}>
      <button
        type="button"
        className={`custom-select-trigger ${!selected ? "placeholder" : ""} ${
          error ? "has-error" : ""
        }`}
        aria-label={ariaLabel}
        aria-haspopup="listbox"
        aria-expanded={open}
        onClick={() => setOpen((current) => !current)}
      >
        {selected?.label ?? placeholder}
        <ChevronDown size={16} aria-hidden="true" />
      </button>
      {open && (
        <div
          className={`custom-select-menu ${menuClassName ?? ""}`}
          role="listbox"
          aria-label={ariaLabel}
        >
          {placeholder && (
            <button
              type="button"
              className={`custom-select-option ${!selected ? "selected" : ""}`}
              role="option"
              aria-selected={!selected}
              onClick={() => {
                onChange("");
                setOpen(false);
              }}
            >
              {placeholder}
            </button>
          )}
          {options.map((option) => (
            <button
              type="button"
              className={`custom-select-option ${
                option.value === value ? "selected" : ""
              }`}
              role="option"
              aria-selected={option.value === value}
              key={option.value}
              onClick={() => {
                onChange(option.value);
                setOpen(false);
              }}
            >
              {option.label}
            </button>
          ))}
        </div>
      )}
      {error && <span className="field-error">{error}</span>}
    </div>
  );
}
