import { ArrowDownToLine, ArrowUpFromLine, Clock3, FileArchive } from "lucide-react";
import React from "react";

export interface BackupHistoryEntry {
  id: string;
  type: "import" | "export";
  fileName: string;
  date: string;
  recordCount?: number;
}

interface BackupViewProps {
  history: BackupHistoryEntry[];
  onImport: () => void;
  onExport: () => void;
}

const formatDate = (value: string) =>
  new Intl.DateTimeFormat("en-US", {
    dateStyle: "medium",
    timeStyle: "short",
  }).format(new Date(value));

export default function BackupView({ history, onImport, onExport }: BackupViewProps) {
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
            <ArrowDownToLine size={22} />
          </div>
          <div>
            <h2>Export backup</h2>
            <p>Download all your records as a JSON file for safekeeping.</p>
          </div>
          <button className="primary-button" onClick={onExport}>
            <ArrowDownToLine size={16} /> Export data
          </button>
        </article>
        <article className="backup-action-card">
          <div className="backup-card-icon import">
            <ArrowUpFromLine size={22} />
          </div>
          <div>
            <h2>Import backup</h2>
            <p>Restore records from a Renewora backup file on your device.</p>
          </div>
          <button className="primary-button backup-import-button" onClick={onImport}>
            <ArrowUpFromLine size={16} /> Import data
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
                  {entry.type === "export" ? <ArrowDownToLine size={16} /> : <ArrowUpFromLine size={16} />}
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
                {entry.recordCount !== undefined && (
                  <span className="backup-history-count">
                    {entry.recordCount} record{entry.recordCount === 1 ? "" : "s"}
                  </span>
                )}
              </div>
            ))}
          </div>
        )}
      </div>
    </section>
  );
}
