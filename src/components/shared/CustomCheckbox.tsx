import { Check } from "lucide-react";
import React from "react";

interface CustomCheckboxProps {
  checked: boolean;
  onChange: (checked: boolean) => void;
  "aria-label"?: string;
  className?: string;
  disabled?: boolean;
  indeterminate?: boolean;
}

export default function CustomCheckbox({
  checked,
  onChange,
  "aria-label": ariaLabel,
  className = "",
  disabled = false,
  indeterminate = false,
}: CustomCheckboxProps) {
  const handleClick = (e: React.MouseEvent) => {
    e.stopPropagation();
    if (disabled) return;
    onChange(!checked);
  };

  const handleKeyDown = (e: React.KeyboardEvent) => {
    if (e.key === " " || e.key === "Enter") {
      e.preventDefault();
      e.stopPropagation();
      if (!disabled) onChange(!checked);
    }
  };

  return (
    <button
      type="button"
      role="checkbox"
      aria-checked={indeterminate ? "mixed" : checked}
      aria-label={ariaLabel}
      disabled={disabled}
      onClick={handleClick}
      onKeyDown={handleKeyDown}
      className={`custom-checkbox ${checked ? "checked" : ""} ${
        indeterminate ? "indeterminate" : ""
      } ${disabled ? "disabled" : ""} ${className}`}
    >
      {checked && <Check size={11} strokeWidth={3} className="custom-checkbox-icon" />}
      {indeterminate && !checked && <span className="custom-checkbox-dash" />}
    </button>
  );
}
