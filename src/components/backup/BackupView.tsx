import { ArrowDownToLine, ArrowUpFromLine, Clock3, FileArchive } from "lucide-react";
import React from "react";
import CustomCheckbox from "../shared/CustomCheckbox";

export interface BackupHistoryEntry {
  id: string;
  type: "import" | "export";
  fileName: string;
  date: string;
  recordCount?: number;
  itemSummary?: string;
}

export type BackupSelection = {
  subscriptions: boolean;
  categories: boolean;
  accounts: boolean;
};

interface BackupViewProps {
  history: BackupHistoryEntry[];
  counts: { subscriptions: number; categories: number; accounts: number };
  onImport: (selection: BackupSelection) => void;
  onExport: (selection: BackupSelection) => void;
}

const formatDate = (value: string) =>
  new Intl.DateTimeFormat("en-US", {
    dateStyle: "medium",
    timeStyle: "short",
  }).format(new Date(value));

export default function BackupView({ history, counts, onImport, onExport }: BackupViewProps) {
  const [exportSelection, setExportSelection] = React.useState<BackupSelection>({
    subscriptions: true,
    categories: true,
    accounts: true,
  });
  const [importSelection, setImportSelection] = React.useState<BackupSelection>({
    subscriptions: true,
    categories: true,
    accounts: true,
  });
  const toggle = (
    setter: React.Dispatch<React.SetStateAction<BackupSelection>>,
    key: keyof BackupSelection
  ) => setter((current) => ({ ...current, [key]: !current[key] }));
  const selectionOptions: { key: keyof BackupSelection; label: string }[] = [
    { key: "subscriptions", label: "Records" },
    { key: "categories", label: "Categories" },
    { key: "accounts", label: "Accounts" },
  ];
  return (
    <section className="content">
      <div className="page-heading">
        <div>
          <p className="eyebrow">Protect your data</p>
          <h1>Backup center <span>✦</span></h1>
          <p className="subheading">
            Export a copy of your records or restore them from a previous backup.
          </p>
        </div>
      </div>

      <div className="backup-action-grid">
        <article className="backup-action-card">
          <div className="backup-card-icon export">
            <ArrowUpFromLine size={22} />
          </div>
          <div className="backup-card-content">
            <h2>Export backup</h2>
            <p>Choose which data to include in the downloaded JSON file.</p>
            <div className="backup-selection">
              {selectionOptions.map(({ key, label }) => (
                <div className="backup-selection-option" key={key}>
                  <CustomCheckbox
                    checked={exportSelection[key]}
                    onChange={() => toggle(setExportSelection, key)}
                    aria-label={`Include ${label}`}
                  />
                  <span className="backup-selection-name">{label}</span>
                  <em>{counts[key]}</em>
                </div>
              ))}
            </div>
          </div>
          <button className="primary-button backup-export-button" onClick={() => onExport(exportSelection)} disabled={!Object.values(exportSelection).some(Boolean)}>
            <ArrowUpFromLine size={16} /> Export data
          </button>
        </article>
        <article className="backup-action-card">
          <div className="backup-card-icon import">
            <ArrowDownToLine size={22} />
          </div>
          <div className="backup-card-content">
            <h2>Import backup</h2>
            <p>Choose which data to restore from a Renewora backup file.</p>
            <div className="backup-selection">
              {selectionOptions.map(({ key, label }) => (
                <div className="backup-selection-option" key={key}>
                  <CustomCheckbox
                    checked={importSelection[key]}
                    onChange={() => toggle(setImportSelection, key)}
                    aria-label={`Restore ${label}`}
                  />
                  <span className="backup-selection-name">{label}</span>
                  <em>{counts[key]}</em>
                </div>
              ))}
            </div>
          </div>
          <button className="primary-button backup-import-button" onClick={() => onImport(importSelection)} disabled={!Object.values(importSelection).some(Boolean)}>
            <ArrowDownToLine size={16} /> Import data
          </button>
        </article>
      </div>

      <div className="backup-history-card">
        <div className="section-heading">
          <div>
            <h2>File history</h2>
            <p>Recent backup activity on this device.</p>
          </div>
          <Clock3 size={20} />
        </div>
        {history.length === 0 ? (
          <div className="backup-history-empty">
            <FileArchive size={28} />
            <p>No backup activity yet.</p>
          </div>
        ) : (
          <div className="backup-history-list">
            {history.map((entry) => (
              <div className="backup-history-row" key={entry.id}>
                <div className={`backup-history-icon ${entry.type}`}>
                  {entry.type === "export" ? <ArrowUpFromLine size={16} /> : <ArrowDownToLine size={16} />}
                </div>
                <div className="backup-history-info">
                  <strong>{entry.fileName}</strong>
                  <span>
                    {formatDate(entry.date)}
                  </span>
                </div>
                <span className={`backup-history-tag ${entry.type}`}>
                  {entry.type === "export" ? "Export" : "Import"}
                </span>
                <span className="backup-history-count">
                  {entry.itemSummary ??
                    (entry.recordCount !== undefined
                      ? `${entry.recordCount} record${entry.recordCount === 1 ? "" : "s"}`
                      : "No item details")}
                </span>
              </div>
            ))}
          </div>
        )}
      </div>
    </section>
  );
}
