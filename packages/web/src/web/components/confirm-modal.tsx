import { motion, AnimatePresence } from "framer-motion";

interface ConfirmModalProps {
  open: boolean;
  title: string;
  message: string;
  confirmLabel?: string;
  cancelLabel?: string;
  danger?: boolean;
  loading?: boolean;
  onConfirm: () => void;
  onCancel: () => void;
}

export function ConfirmModal({
  open,
  title,
  message,
  confirmLabel = "Delete",
  cancelLabel = "Cancel",
  danger = true,
  loading = false,
  onConfirm,
  onCancel,
}: ConfirmModalProps) {
  return (
    <AnimatePresence>
      {open && (
        <motion.div
          className="modal-backdrop"
          initial={{ opacity: 0 }}
          animate={{ opacity: 1 }}
          exit={{ opacity: 0 }}
          onClick={onCancel}
        >
          <motion.div
            className="modal"
            initial={{ opacity: 0, scale: 0.94, y: 16 }}
            animate={{ opacity: 1, scale: 1, y: 0 }}
            exit={{ opacity: 0, scale: 0.94 }}
            onClick={e => e.stopPropagation()}
            style={{ maxWidth: 380 }}
          >
            {/* Icon */}
            <div style={{
              width: 44, height: 44, borderRadius: 12,
              background: danger ? "var(--red-light)" : "var(--accent-light)",
              border: `1px solid ${danger ? "rgba(242,120,120,0.25)" : "var(--border-accent)"}`,
              display: "flex", alignItems: "center", justifyContent: "center",
              marginBottom: 16, fontSize: 20,
            }}>
              {danger ? "🗑️" : "✅"}
            </div>

            <div style={{ fontSize: 16, fontWeight: 600, color: "var(--text-1)", letterSpacing: "-0.02em", marginBottom: 8 }}>
              {title}
            </div>
            <div style={{ fontSize: 13.5, color: "var(--text-2)", lineHeight: 1.6, marginBottom: 24 }}>
              {message}
            </div>

            <div style={{ display: "flex", gap: 8 }}>
              <button
                className="btn btn-secondary"
                style={{ flex: 1 }}
                onClick={onCancel}
                disabled={loading}
              >
                {cancelLabel}
              </button>
              <button
                className={`btn ${danger ? "btn-danger" : "btn-primary"}`}
                style={{ flex: 1, justifyContent: "center" }}
                onClick={onConfirm}
                disabled={loading}
              >
                {loading ? (
                  <div className="spinner" style={{ width: 13, height: 13 }} />
                ) : confirmLabel}
              </button>
            </div>
          </motion.div>
        </motion.div>
      )}
    </AnimatePresence>
  );
}
