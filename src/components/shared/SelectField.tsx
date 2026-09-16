import { ChevronDown, Search } from "lucide-react";
import React, { useEffect, useRef, useState } from "react";

interface SelectOption {
  value: string;
  label: string;
  disabled?: boolean;
  sublabel?: string;
}

interface SelectFieldProps {
  value: string;
  placeholder?: string;
  options: SelectOption[];
  onChange: (value: string) => void;
  "aria-label": string;
  error?: string;
  menuClassName?: string;
  searchable?: boolean;
  searchPlaceholder?: string;
}

export default function SelectField({
  value,
  placeholder,
  options,
  onChange,
  "aria-label": ariaLabel,
  error,
  menuClassName,
  searchable = false,
  searchPlaceholder = "Search...",
}: SelectFieldProps) {
  const [open, setOpen] = useState(false);
  const [searchTerm, setSearchTerm] = useState("");
  const selectRef = useRef<HTMLDivElement>(null);
  const searchInputRef = useRef<HTMLInputElement>(null);
  const selected = options.find((option) => option.value === value);

  useEffect(() => {
    if (!open) {
      setSearchTerm("");
      return;
    }
    const closeOnOutsideClick = (event: MouseEvent) => {
      if (!selectRef.current?.contains(event.target as Node)) setOpen(false);
    };
    document.addEventListener("mousedown", closeOnOutsideClick);
    if (searchable) {
      setTimeout(() => searchInputRef.current?.focus(), 50);
    }
    return () => document.removeEventListener("mousedown", closeOnOutsideClick);
  }, [open, searchable]);

  const filteredOptions = searchable && searchTerm.trim()
    ? options.filter((option) =>
        option.label.toLowerCase().includes(searchTerm.toLowerCase().trim()) ||
        option.sublabel?.toLowerCase().includes(searchTerm.toLowerCase().trim())
      )
    : options;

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
        <span className="truncate">{selected?.label ?? placeholder}</span>
        <ChevronDown size={16} aria-hidden="true" />
      </button>
      {open && (
        <div
          className={`custom-select-menu ${searchable ? "searchable-menu" : ""} ${
            menuClassName ?? ""
          }`}
          role="listbox"
          aria-label={ariaLabel}
        >
          {searchable && (
            <div className="select-search-container" onClick={(e) => e.stopPropagation()}>
              <Search size={14} className="select-search-icon" />
              <input
                ref={searchInputRef}
                type="text"
                className="select-search-input"
                placeholder={searchPlaceholder}
                value={searchTerm}
                onChange={(e) => setSearchTerm(e.target.value)}
                onKeyDown={(e) => e.stopPropagation()}
              />
            </div>
          )}

          <div className="select-options-list">
            {placeholder && !searchTerm && (
              <button
                type="button"
                className={`custom-select-option ${
                  !selected ? "selected" : ""
                }`}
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

            {filteredOptions.length === 0 ? (
              <div className="select-empty-results">No matches found</div>
            ) : (
              filteredOptions.map((option) => (
                <button
                  type="button"
                  className={`custom-select-option ${
                    option.value === value ? "selected" : ""
                  } ${option.disabled ? "disabled" : ""}`}
                  role="option"
                  aria-selected={option.value === value}
                  disabled={option.disabled}
                  key={option.value}
                  onClick={() => {
                    if (option.disabled) return;
                    onChange(option.value);
                    setOpen(false);
                  }}
                >
                  <span>{option.label}</span>
                  {option.sublabel && (
                    <span className="select-option-sublabel">{option.sublabel}</span>
                  )}
                </button>
              ))
            )}
          </div>
        </div>
      )}
      {error && <span className="field-error">{error}</span>}
    </div>
  );
}
