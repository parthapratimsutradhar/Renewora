import React from "react";

interface StatCardProps {
  icon: React.ReactNode;
  label: string;
  value: string;
  helper: string;
  accent: string;
}

export default function StatCard({ icon, label, value, helper, accent }: StatCardProps) {
  return (
    <div className="stat-card">
      <div className={`stat-icon ${accent}`}>{icon}</div>
      <div>
        <p>{label}</p>
        <strong>{value}</strong>
        <span>{helper}</span>
      </div>
    </div>
  );
}
