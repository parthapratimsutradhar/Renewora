import { Eye, EyeOff, X } from "lucide-react";
import React, { useState } from "react";
import type { Account } from "../../types";

interface AccountModalProps {
  initial: Account | null;
  onClose: () => void;
  onSave: (account: Account) => Promise<void>;
}

export default function AccountModal({ initial, onClose, onSave }: AccountModalProps) {
  const [form, setForm] = useState<Account>(() => initial
    ? {
      ...initial,
      email: initial.email ?? "",
      phone: initial.phone ?? "",
      password: initial.password ?? "",
    }
    : {
      id: crypto.randomUUID(),
      email: "",
      phone: "",
      password: "",
      createdAt: new Date().toISOString(),
      updatedAt: new Date().toISOString(),
    });
  const [showPassword, setShowPassword] = useState(false);
  const [saving, setSaving] = useState(false);
  const [error, setError] = useState("");

  const submit = async (event: React.FormEvent) => {
    event.preventDefault();
    if (!form.email?.trim()) {
      setError("Enter an email address.");
      return;
    }
    setSaving(true);
    setError("");
    try {
      await onSave({
        ...form,
        email: form.email.trim(),
        phone: form.phone?.trim() ?? "",
        password: form.password?.trim() || null,
      });
    } catch (err) {
      setError(err instanceof Error ? err.message : "Could not save account");
    } finally {
      setSaving(false);
    }
  };

  return (
    <div className="modal-backdrop" onMouseDown={(event) => event.target === event.currentTarget && onClose()}>
      <form className="modal account-modal" onSubmit={submit}>
        <div className="modal-header">
          <div><p className="eyebrow">{initial ? "Update details" : "New Gmail account"}</p><h2>{initial ? "Edit account" : "Add an account"}</h2></div>
          <button type="button" className="close-button" onClick={onClose} aria-label="Close account form"><X size={19} /></button>
        </div>
        <div className="form-grid">
          <label className="form-field">Email
            <input type="email" placeholder="name@gmail.com" value={form.email} onChange={(e) => setForm((current) => ({ ...current, email: e.target.value }))} autoFocus required />
          </label>
          <label className="form-field">Phone
            <input type="tel" placeholder="Phone number" value={form.phone} onChange={(e) => setForm((current) => ({ ...current, phone: e.target.value }))} />
          </label>
          <label className="form-field account-password-field">Password
            <div className="password-input">
              <input type={showPassword ? "text" : "password"} placeholder="Account password" value={form.password ?? ""} onChange={(e) => setForm((current) => ({ ...current, password: e.target.value }))} />
              <button type="button" onClick={() => setShowPassword((current) => !current)} aria-label={showPassword ? "Hide password" : "Show password"}>{showPassword ? <EyeOff size={16} /> : <Eye size={16} />}</button>
            </div>
          </label>
        </div>
        {error && <p className="form-error">{error}</p>}
        <div className="modal-actions">
          <button type="button" className="secondary-button" onClick={onClose}>Cancel</button>
          <button className="primary-button" disabled={saving}>{saving ? "Saving..." : initial ? "Save changes" : "Add account"}</button>
        </div>
      </form>
    </div>
  );
}
