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
  const [highlightedIndex, setHighlightedIndex] = useState(-1);
  const selectRef = useRef<HTMLDivElement>(null);
  const optionsListRef = useRef<HTMLDivElement>(null);
  const searchInputRef = useRef<HTMLInputElement>(null);
  const selected = options.find((option) => option.value === value);
  const accessibleLabel = selected
    ? `${ariaLabel}: ${selected.label}`
    : ariaLabel;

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
  const keyboardOptions = [
    ...(placeholder && !searchTerm ? [{ value: "", label: placeholder }] : []),
    ...filteredOptions.filter((option) => !option.disabled),
  ];

  useEffect(() => {
    if (!open) {
      setHighlightedIndex(-1);
      return;
    }
    const selectedIndex = keyboardOptions.findIndex((option) => option.value === value);
    setHighlightedIndex(selectedIndex >= 0 ? selectedIndex : keyboardOptions.length > 0 ? 0 : -1);
  }, [open, searchTerm, value, options.length]);

  useEffect(() => {
    if (!open || highlightedIndex < 0) return;
    const highlightedOption = optionsListRef.current?.querySelector<HTMLButtonElement>(
      `[data-keyboard-index="${highlightedIndex}"]`
    );
    highlightedOption?.scrollIntoView({ block: "nearest" });
  }, [highlightedIndex, open]);

  const chooseOption = (option: SelectOption) => {
    if (option.disabled) return;
    onChange(option.value);
    setOpen(false);
  };

  const handleKeyDown = (event: React.KeyboardEvent) => {
    if (event.key === "ArrowDown" || event.key === "ArrowUp") {
      event.preventDefault();
      if (!open) {
        setOpen(true);
        return;
      }
      if (keyboardOptions.length === 0) return;
      const direction = event.key === "ArrowDown" ? 1 : -1;
      setHighlightedIndex((current) =>
        current < 0
          ? direction === 1 ? 0 : keyboardOptions.length - 1
          : (current + direction + keyboardOptions.length) % keyboardOptions.length
      );
      return;
    }
    if (event.key === "Enter" || event.key === " ") {
      if (!open) {
        event.preventDefault();
        setOpen(true);
      } else if (highlightedIndex >= 0) {
        event.preventDefault();
        chooseOption(keyboardOptions[highlightedIndex]);
      }
      return;
    }
    if (event.key === "Escape" && open) {
      event.preventDefault();
      setOpen(false);
    }
  };

  return (
    <div className="custom-select" ref={selectRef}>
      <button
        type="button"
        className={`custom-select-trigger ${!selected ? "placeholder" : ""} ${
          error ? "has-error" : ""
        }`}
        aria-label={accessibleLabel}
        aria-haspopup="listbox"
        aria-expanded={open}
        onKeyDown={handleKeyDown}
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
                onKeyDown={handleKeyDown}
              />
            </div>
          )}

          <div className="select-options-list" ref={optionsListRef}>
            {placeholder && !searchTerm && (
              <button
                type="button"
                className={`custom-select-option ${
                  !selected ? "selected" : ""
                } ${highlightedIndex === 0 ? "highlighted" : ""}`}
                data-keyboard-index={0}
                role="option"
                aria-selected={!selected}
                onClick={() => chooseOption({ value: "", label: placeholder })}
              >
                {placeholder}
              </button>
            )}

            {filteredOptions.length === 0 ? (
              <div className="select-empty-results">No matches found</div>
            ) : (
              filteredOptions.map((option) => {
                const keyboardIndex = keyboardOptions.findIndex((item) => item.value === option.value);
                return (
                <button
                  type="button"
                  className={`custom-select-option ${
                    option.value === value ? "selected" : ""
                  } ${option.disabled ? "disabled" : ""} ${
                    keyboardIndex === highlightedIndex ? "highlighted" : ""
                  }`}
                  data-keyboard-index={keyboardIndex}
                  role="option"
                  aria-selected={option.value === value}
                  disabled={option.disabled}
                  key={option.value}
                  onClick={() => chooseOption(option)}
                >
                  <span>{option.label}</span>
                  {option.sublabel && (
                    <span className="select-option-sublabel">{option.sublabel}</span>
                  )}
                </button>
                );
              })
            )}
          </div>
        </div>
      )}
      {error && <span className="field-error">{error}</span>}
    </div>
  );
}
