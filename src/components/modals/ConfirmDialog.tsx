import { AlertTriangle, X } from "lucide-react";
import React, { useState } from "react";

interface ConfirmDialogProps {
  title: string;
  message: string;
  onClose: () => void;
  onConfirm: () => Promise<void>;
}

export default function ConfirmDialog({
  title,
  message,
  onClose,
  onConfirm,
}: ConfirmDialogProps) {
  const [deleting, setDeleting] = useState(false);

  const confirm = async () => {
    setDeleting(true);
    try {
      await onConfirm();
    } finally {
      setDeleting(false);
    }
  };

  return (
    <div
      className="modal-backdrop"
      onMouseDown={(event) => event.target === event.currentTarget && onClose()}
    >
      <div className="confirm-dialog" role="alertdialog" aria-modal="true">
        <div className="confirm-dialog-icon">
          <AlertTriangle size={21} />
        </div>
        <div className="confirm-dialog-content">
          <div className="modal-header">
            <h2>{title}</h2>
            <button
              type="button"
              className="close-button"
              onClick={onClose}
              aria-label="Close confirmation"
              disabled={deleting}
            >
              <X size={19} />
            </button>
          </div>
          <p>{message}</p>
          <div className="modal-actions">
            <button
              type="button"
              className="secondary-button"
              onClick={onClose}
              disabled={deleting}
            >
              Cancel
            </button>
            <button
              type="button"
              className="danger-button"
              onClick={confirm}
              disabled={deleting}
            >
              {deleting ? "Deleting..." : "Delete"}
            </button>
          </div>
        </div>
      </div>
    </div>
  );
}
