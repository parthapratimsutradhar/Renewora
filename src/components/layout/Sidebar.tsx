import {
  ArrowDownToLine,
  ArrowUpFromLine,
  CalendarDays,
  Cloud,
  FolderCog,
  LayoutDashboard,
} from "lucide-react";
import React from "react";

interface SidebarProps {
  view: "overview" | "calendar" | "categories";
  mobileNav: boolean;
  onNavigate: (view: "overview" | "calendar" | "categories") => void;
  onImport: () => void;
  onExport: () => void;
}

export default function Sidebar({
  view,
  mobileNav,
  onNavigate,
  onImport,
  onExport,
}: SidebarProps) {
  return (
    <aside className={`sidebar ${mobileNav ? "sidebar-open" : ""}`}>
      <button
        className="brand"
        type="button"
        onClick={() => onNavigate("overview")}
        aria-label="Go to Overview"
      >
        <img className="brand-logo" src="./logo.svg" alt="Renewora" />
        <span>Renewora</span>
      </button>

      <nav>
        <p className="nav-label">Workspace</p>
        <button
          className={`nav-item ${view === "overview" ? "active" : ""}`}
          onClick={() => onNavigate("overview")}
        >
          <LayoutDashboard size={18} /> Overview
        </button>
        <button
          className={`nav-item ${view === "calendar" ? "active" : ""}`}
          onClick={() => onNavigate("calendar")}
        >
          <CalendarDays size={18} /> Calendar
        </button>

        <p className="nav-label nav-spaced">Manage</p>
        <button
          className={`nav-item ${view === "categories" ? "active" : ""}`}
          onClick={() => onNavigate("categories")}
        >
          <FolderCog size={18} /> Categories
        </button>
        <button className="nav-item" onClick={onImport}>
          <ArrowUpFromLine size={18} /> Import Backup
        </button>
        <button className="nav-item" onClick={onExport}>
          <ArrowDownToLine size={18} /> Export Backup
        </button>
      </nav>

      <div className="sidebar-bottom">
        <div className="privacy-card">
          <Cloud size={17} />
          <div>
            <strong>Private by design</strong>
            <span>Your data stays on this device. No cloud, no tracking.</span>
          </div>
        </div>
      </div>
    </aside>
  );
}
