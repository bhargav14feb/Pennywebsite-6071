import { useState } from "react";
import { motion, AnimatePresence } from "framer-motion";
import { useQuery, useMutation, useQueryClient } from "@tanstack/react-query";
import { api } from "../lib/api";
import { ConfirmModal } from "../components/confirm-modal";

const SUB_ICONS = ["📱", "🎬", "🎵", "▶️", "🎮", "📰", "☁️", "🛡️", "💊", "🏋️", "✦", "📦", "🎓", "🛒"];

export default function SubscriptionsPage() {
  const queryClient = useQueryClient();
  const [showForm, setShowForm] = useState(false);
  const [formData, setFormData] = useState({ name: "", icon: "📦", amount: "", renewalDate: "" });
  const [error, setError] = useState("");

  const { data, isLoading } = useQuery({
    queryKey: ["subscriptions"],
    queryFn: async () => (await api.subscriptions.$get()).json(),
  });

  const addMutation = useMutation({
    mutationFn: async (sub: any) => (await api.subscriptions.$post({ json: sub })).json(),
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ["subscriptions"] });
      setShowForm(false);
      setFormData({ name: "", icon: "📦", amount: "", renewalDate: "" });
      setError("");
    },
    onError: () => setError("Failed to add subscription. Try again."),
  });

  const toggleMutation = useMutation({
    mutationFn: async ({ id, isActive }: { id: string; isActive: boolean }) =>
      (await api.subscriptions[":id"].$patch({ param: { id }, json: { isActive } })).json(),
    onSuccess: () => queryClient.invalidateQueries({ queryKey: ["subscriptions"] }),
  });

  const deleteMutation = useMutation({
    mutationFn: async (id: string) =>
      (await api.subscriptions[":id"].$delete({ param: { id } })).json(),
    onSuccess: () => queryClient.invalidateQueries({ queryKey: ["subscriptions"] }),
  });

  const [deleteTarget, setDeleteTarget] = useState<string | null>(null);

  const subscriptions = (data as any)?.subscriptions || [];
  const active = subscriptions.filter((s: any) => s.isActive);
  const paused = subscriptions.filter((s: any) => !s.isActive);
  const monthlyTotal = active.reduce((sum: number, s: any) => sum + (s.amount || 0), 0);

  return (
    <div className="page-content page-enter">
      {/* Header */}
      <div className="page-header" style={{ display: "flex", alignItems: "flex-start", justifyContent: "space-between" }}>
        <div>
          <h1 className="page-title">Subscriptions</h1>
          <p className="page-subtitle">{active.length} active · {paused.length} paused</p>
        </div>
        <button className="btn btn-primary" onClick={() => setShowForm(true)}>
          <svg width="12" height="12" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2.5" strokeLinecap="round"><line x1="12" y1="5" x2="12" y2="19"/><line x1="5" y1="12" x2="19" y2="12"/></svg>
          Add
        </button>
      </div>

      {/* Monthly total card */}
      {active.length > 0 && (
        <motion.div
          className="card"
          initial={{ opacity: 0, y: 8 }}
          animate={{ opacity: 1, y: 0 }}
          style={{
            display: "flex", alignItems: "center", justifyContent: "space-between",
            marginBottom: 20, padding: "16px 20px",
            background: "var(--accent-pale)",
            border: "1px solid var(--border-accent)",
          }}
        >
          <div>
            <div style={{ fontSize: 11, fontWeight: 600, letterSpacing: "0.07em", textTransform: "uppercase", color: "var(--accent)", marginBottom: 4 }}>
              Monthly Total
            </div>
            <div style={{ fontSize: 28, fontWeight: 700, color: "var(--text-1)", letterSpacing: "-0.04em" }}>
              ₹{monthlyTotal.toLocaleString("en-IN")}
            </div>
          </div>
          <div style={{ fontSize: 13, color: "var(--text-3)", textAlign: "right" }}>
            <div>₹{(monthlyTotal * 12).toLocaleString("en-IN")}</div>
            <div style={{ fontSize: 11, marginTop: 2 }}>per year</div>
          </div>
        </motion.div>
      )}

      {/* Loading */}
      {isLoading ? (
        <div style={{ display: "flex", flexDirection: "column", gap: 8 }}>
          {[...Array(4)].map((_, i) => <div key={i} className="skeleton" style={{ height: 68, borderRadius: 12 }} />)}
        </div>
      ) : subscriptions.length === 0 ? (
        <div className="empty-state">
          <div className="empty-state-icon">📦</div>
          <div className="empty-state-text">No subscriptions tracked yet</div>
          <button className="btn btn-primary mt-3" onClick={() => setShowForm(true)}>Add first subscription</button>
        </div>
      ) : (
        <>
          {/* Active subscriptions */}
          {active.length > 0 && (
            <div style={{ marginBottom: 24 }}>
              <div style={{ fontSize: 11, fontWeight: 600, letterSpacing: "0.07em", textTransform: "uppercase", color: "var(--text-3)", marginBottom: 10 }}>
                Active
              </div>
              <div style={{ display: "flex", flexDirection: "column", gap: 6 }}>
                {active.map((sub: any, i: number) => (
                  <SubCard
                    key={sub.id}
                    sub={sub}
                    index={i}
                    onToggle={() => toggleMutation.mutate({ id: sub.id, isActive: false })}
                    onDelete={() => setDeleteTarget(sub.id)}
                  />
                ))}
              </div>
            </div>
          )}

          {/* Paused subscriptions */}
          {paused.length > 0 && (
            <div>
              <div style={{ fontSize: 11, fontWeight: 600, letterSpacing: "0.07em", textTransform: "uppercase", color: "var(--text-3)", marginBottom: 10 }}>
                Paused
              </div>
              <div style={{ display: "flex", flexDirection: "column", gap: 6 }}>
                {paused.map((sub: any, i: number) => (
                  <SubCard
                    key={sub.id}
                    sub={sub}
                    index={i}
                    onToggle={() => toggleMutation.mutate({ id: sub.id, isActive: true })}
                    onDelete={() => setDeleteTarget(sub.id)}
                    dimmed
                  />
                ))}
              </div>
            </div>
          )}
        </>
      )}

      <ConfirmModal
        open={!!deleteTarget}
        title="Remove Subscription"
        message="Remove this subscription from your tracker? This won't cancel the actual subscription."
        confirmLabel="Remove"
        variant="danger"
        loading={deleteMutation.isPending}
        onConfirm={() => {
          if (deleteTarget) deleteMutation.mutate(deleteTarget);
          setDeleteTarget(null);
        }}
        onCancel={() => setDeleteTarget(null)}
      />

      {/* Add form modal */}
      <AnimatePresence>
        {showForm && (
          <motion.div
            className="modal-backdrop"
            initial={{ opacity: 0 }}
            animate={{ opacity: 1 }}
            exit={{ opacity: 0 }}
            onClick={() => setShowForm(false)}
          >
            <motion.div
              className="modal"
              initial={{ opacity: 0, scale: 0.96, y: 16 }}
              animate={{ opacity: 1, scale: 1, y: 0 }}
              exit={{ opacity: 0, scale: 0.96 }}
              onClick={e => e.stopPropagation()}
            >
              <div className="modal-title">Add Subscription</div>
              <div style={{ display: "flex", flexDirection: "column", gap: 12 }}>
                {/* Icon picker */}
                <div>
                  <div style={{ fontSize: 11, color: "var(--text-3)", marginBottom: 7, letterSpacing: "0.04em", textTransform: "uppercase", fontWeight: 500 }}>Icon</div>
                  <div style={{ display: "flex", flexWrap: "wrap", gap: 6 }}>
                    {SUB_ICONS.map(ic => (
                      <button
                        key={ic}
                        onClick={() => setFormData(p => ({ ...p, icon: ic }))}
                        style={{
                          width: 36, height: 36, fontSize: 18, borderRadius: 8,
                          background: formData.icon === ic ? "var(--accent-light)" : "var(--surface-2)",
                          border: formData.icon === ic ? "1px solid var(--border-accent)" : "1px solid var(--border)",
                          cursor: "pointer", display: "flex", alignItems: "center", justifyContent: "center",
                          transition: "all 0.15s",
                        }}
                      >
                        {ic}
                      </button>
                    ))}
                  </div>
                </div>

                <input
                  className="input"
                  placeholder="Service name (e.g. Netflix)"
                  value={formData.name}
                  onChange={e => setFormData(p => ({ ...p, name: e.target.value }))}
                  autoFocus
                />
                <input
                  className="input"
                  type="number"
                  placeholder="Monthly cost (₹)"
                  value={formData.amount}
                  onChange={e => setFormData(p => ({ ...p, amount: e.target.value }))}
                />
                <input
                  className="input"
                  placeholder='Renewal date (e.g. "Jun 1" or "15th")'
                  value={formData.renewalDate}
                  onChange={e => setFormData(p => ({ ...p, renewalDate: e.target.value }))}
                />

                {error && (
                  <div style={{ padding: "8px 12px", background: "var(--red-light)", borderRadius: 8, fontSize: 12.5, color: "var(--red)" }}>
                    {error}
                  </div>
                )}

                <div style={{ display: "flex", gap: 8, marginTop: 4 }}>
                  <button className="btn btn-secondary" style={{ flex: 1 }} onClick={() => setShowForm(false)}>Cancel</button>
                  <button
                    className="btn btn-primary"
                    style={{ flex: 1 }}
                    disabled={!formData.name || !formData.amount || addMutation.isPending}
                    onClick={() => addMutation.mutate({
                      name: formData.name,
                      icon: formData.icon,
                      amount: parseFloat(formData.amount),
                      renewalDate: formData.renewalDate || undefined,
                      isActive: true,
                    })}
                  >
                    {addMutation.isPending ? "Adding…" : "Add Subscription"}
                  </button>
                </div>
              </div>
            </motion.div>
          </motion.div>
        )}
      </AnimatePresence>
    </div>
  );
}

function SubCard({ sub, index, onToggle, onDelete, dimmed = false }: {
  sub: any; index: number; onToggle: () => void; onDelete: () => void; dimmed?: boolean;
}) {
  return (
    <motion.div
      initial={{ opacity: 0, y: 8 }}
      animate={{ opacity: 1, y: 0 }}
      transition={{ delay: index * 0.05, duration: 0.28 }}
      style={{
        display: "flex", alignItems: "center", gap: 12,
        background: "var(--surface)",
        border: "1px solid var(--border)",
        borderRadius: 12, padding: "12px 14px",
        opacity: dimmed ? 0.55 : 1,
        transition: "border-color 0.15s, opacity 0.15s",
      }}
      onMouseEnter={e => (e.currentTarget.style.borderColor = "var(--border-light)")}
      onMouseLeave={e => (e.currentTarget.style.borderColor = "var(--border)")}
    >
      <div style={{
        width: 40, height: 40, borderRadius: 11,
        background: "var(--surface-2)",
        border: "1px solid var(--border)",
        display: "flex", alignItems: "center", justifyContent: "center",
        fontSize: 19, flexShrink: 0,
      }}>
        {sub.icon || "📦"}
      </div>

      <div style={{ flex: 1, minWidth: 0 }}>
        <div style={{ fontSize: 13.5, fontWeight: 500, color: "var(--text-1)", letterSpacing: "-0.01em" }}>
          {sub.name}
        </div>
        {sub.renewalDate && (
          <div style={{ fontSize: 11.5, color: "var(--text-3)", marginTop: 2 }}>
            Renews {sub.renewalDate}
          </div>
        )}
      </div>

      <div style={{ display: "flex", alignItems: "center", gap: 12 }}>
        <div style={{ textAlign: "right" }}>
          <div style={{ fontSize: 14, fontWeight: 600, color: "var(--text-1)", letterSpacing: "-0.02em" }}>
            ₹{sub.amount?.toLocaleString("en-IN")}
          </div>
          <div style={{ fontSize: 10, color: "var(--text-4)", marginTop: 1 }}>/mo</div>
        </div>

        {/* Toggle */}
        <label className="toggle" title={sub.isActive ? "Pause subscription" : "Activate subscription"}>
          <input type="checkbox" checked={sub.isActive} onChange={onToggle} />
          <span className="toggle-slider" />
        </label>

        {/* Delete */}
        <button
          onClick={onDelete}
          style={{
            background: "none", border: "none", cursor: "pointer",
            padding: 4, color: "var(--text-3)", borderRadius: 6,
            display: "flex", alignItems: "center",
            transition: "color 0.15s",
          }}
          onMouseEnter={e => (e.currentTarget.style.color = "var(--red)")}
          onMouseLeave={e => (e.currentTarget.style.color = "var(--text-3)")}
        >
          <svg width="14" height="14" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round">
            <polyline points="3 6 5 6 21 6"/><path d="M19 6v14a2 2 0 0 1-2 2H7a2 2 0 0 1-2-2V6m3 0V4a1 1 0 0 1 1-1h4a1 1 0 0 1 1 1v2"/>
          </svg>
        </button>
      </div>
    </motion.div>
  );
}
