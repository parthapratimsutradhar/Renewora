import { Search, X } from "lucide-react";
import { useRef } from "react";

interface SearchBoxProps {
  value: string;
  onChange: (value: string) => void;
  placeholder: string;
  id?: string;
  name?: string;
  "aria-label"?: string;
}

export default function SearchBox({
  value,
  onChange,
  placeholder,
  id,
  name,
  "aria-label": ariaLabel,
}: SearchBoxProps) {
  const inputRef = useRef<HTMLInputElement>(null);

  return (
    <div className="search-box">
      <Search size={17} aria-hidden="true" />
      <input
        ref={inputRef}
        id={id}
        name={name}
        placeholder={placeholder}
        aria-label={ariaLabel ?? placeholder}
        value={value}
        onChange={(event) => onChange(event.target.value)}
      />
      {value ? (
        <button
          type="button"
          className="search-clear"
          onClick={() => {
            onChange("");
            inputRef.current?.focus();
          }}
          aria-label="Clear search"
        >
          <X size={14} />
        </button>
      ) : null}
    </div>
  );
}
