import { ChevronRight, CircleHelp, Menu } from "lucide-react";
import React from "react";

interface TopbarProps {
  view: "overview" | "calendar" | "categories" | "accounts" | "backup";
  onMenuClick: () => void;
  onHelp: (message: string) => void;
}

const viewLabels: Record<string, string> = {
  overview: "Overview",
  calendar: "Calendar",
  categories: "Categories",
  accounts: "Accounts",
  backup: "Backup",
};

const viewSections: Record<string, string> = {
  overview: "Workspace",
  calendar: "Workspace",
  categories: "Manage",
  accounts: "Manage",
  backup: "Manage",
};

const helpMessages: Record<string, string> = {
  overview:
    "Add records with your own category and custom fields. Use filters to find renewals and expiries quickly.",
  calendar:
    "Select a date or record in the calendar to review its renewal or expiry details.",
  categories:
    "Create categories and define custom fields. Those fields can be filled in when you add a record.",
  accounts:
    "Add Gmail accounts here, then select an account when creating a record.",
  backup:
    "Export your records for safekeeping or import a previous Renewora backup. Recent activity appears in file history.",
};

export default function Topbar({ view, onMenuClick, onHelp }: TopbarProps) {
  return (
    <header className="topbar">
      <button className="mobile-menu" onClick={onMenuClick} aria-label="Open navigation">
        <Menu size={22} />
      </button>
      <div className="breadcrumbs">
        {viewSections[view]} <ChevronRight size={14} /> <strong>{viewLabels[view]}</strong>
      </div>
      <div className="top-actions">
        <button
          className="icon-button"
          onClick={() => onHelp(helpMessages[view])}
          aria-label={`Help for ${viewLabels[view]}`}
          title={`Help for ${viewLabels[view]}`}
        >
          <CircleHelp size={18} />
        </button>
      </div>
    </header>
  );
}
