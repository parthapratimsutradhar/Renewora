import { ChevronRight, CircleHelp, Menu } from "lucide-react";
import React from "react";

interface TopbarProps {
  view: "overview" | "calendar" | "categories";
  onMenuClick: () => void;
  onHelp: () => void;
}

const viewLabels: Record<string, string> = {
  overview: "Overview",
  calendar: "Calendar",
  categories: "Categories",
};

export default function Topbar({ view, onMenuClick, onHelp }: TopbarProps) {
  return (
    <header className="topbar">
      <button className="mobile-menu" onClick={onMenuClick}>
        <Menu size={22} />
      </button>
      <div className="breadcrumbs">
        Workspace <ChevronRight size={14} /> <strong>{viewLabels[view]}</strong>
      </div>
      <div className="top-actions">
        <button className="icon-button" onClick={onHelp} aria-label="Help">
          <CircleHelp size={18} />
        </button>
      </div>
    </header>
  );
}
