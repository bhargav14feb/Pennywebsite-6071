import { useState } from "react";
import { motion, AnimatePresence } from "framer-motion";
import { useQuery, useMutation, useQueryClient } from "@tanstack/react-query";
import { api } from "../lib/api";
import { ConfirmModal } from "../components/confirm-modal";

const EMOJIS = ["🎯", "💻", "📱", "🕶️", "✈️", "🏠", "🚗", "📚", "🎮", "👟", "💍", "🎸", "💪", "🌍", "💰"];

function estimateMonths(current: number, target: number, monthly = 3000): string {
  const remaining = target - current;
  if (remaining <= 0) return "Goal reached! 🎉";
  const months = Math.ceil(remaining / monthly);
  if (months <= 1) return "Less than a month away!";
  if (months <= 12) return `~${months} months at ₹${monthly.toLocaleString("en-IN")}/mo`;
  const years = Math.floor(months / 12);
  const rem = months % 12;
  return `~${years}y ${rem}m at ₹${monthly.toLocaleString("en-IN")}/mo`;
}

export default function GoalsPage() {
  const queryClient = useQueryClient();
  const [showForm, setShowForm] = useState(false);
  const [addingTo, setAddingTo] = useState<string | null>(null);
  const [addAmount, setAddAmount] = useState("");
  const [formData, setFormData] = useState({ name: "", emoji: "🎯", targetAmount: "", currentAmount: "0", targetDate: "" });
  const [deleteTarget, setDeleteTarget] = useState<string | null>(null);

  const { data, isLoading } = useQuery({
    queryKey: ["goals"],
    queryFn: async () => (await api.goals.$get()).json(),
  });

  const addGoalMutation = useMutation({
    mutationFn: async (goal: any) => (await api.goals.$post({ json: goal })).json(),
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ["goals"] });
      setShowForm(false);
      setFormData({ name: "", emoji: "🎯", targetAmount: "", currentAmount: "0", targetDate: "" });
    },
  });

  const updateGoalMutation = useMutation({
    mutationFn: async ({ id, currentAmount }: { id: string; currentAmount: number }) =>
      (await api.goals[":id"].$patch({ param: { id }, json: { currentAmount } })).json(),
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ["goals"] });
      setAddingTo(null);
      setAddAmount("");
    },
  });

  const deleteGoalMutation = useMutation({
    mutationFn: async (id: string) =>
      (await api.goals[":id"].$delete({ param: { id } })).json(),
    onSuccess: () => queryClient.invalidateQueries({ queryKey: ["goals"] }),
  });

  const goals = (data as any)?.goals || [];

  return (
    <div className="page-content page-enter">
      {/* Header */}
      <div className="page-header" style={{ display: "flex", alignItems: "flex-start", justifyContent: "space-between" }}>
        <div>
          <h1 className="page-title">Savings Goals</h1>
          <p className="page-subtitle">{goals.length} goal{goals.length !== 1 ? "s" : ""} tracked</p>
        </div>
        <button className="btn btn-primary" onClick={() => setShowForm(true)}>
          <svg width="12" height="12" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2.5" strokeLinecap="round"><line x1="12" y1="5" x2="12" y2="19"/><line x1="5" y1="12" x2="19" y2="12"/></svg>
          New Goal
        </button>
      </div>

      {/* Goals list */}
      {isLoading ? (
        <div style={{ display: "flex", flexDirection: "column", gap: 12 }}>
          {[...Array(3)].map((_, i) => <div key={i} className="skeleton" style={{ height: 140, borderRadius: 14 }} />)}
        </div>
      ) : goals.length === 0 ? (
        <div className="empty-state">
          <div className="empty-state-icon">🎯</div>
          <div className="empty-state-text">No goals yet — create your first savings goal</div>
          <button className="btn btn-primary mt-3" onClick={() => setShowForm(true)}>Create a goal</button>
        </div>
      ) : (
        <div style={{ display: "flex", flexDirection: "column", gap: 10 }}>
          {goals.map((goal: any, i: number) => {
            const pct = goal.targetAmount > 0
              ? Math.min(100, Math.round((goal.currentAmount / goal.targetAmount) * 100))
              : 0;
            const done = pct >= 100;
            return (
              <motion.div
                key={goal.id}
                className="card"
                initial={{ opacity: 0, y: 12 }}
                animate={{ opacity: 1, y: 0 }}
                transition={{ delay: i * 0.06, duration: 0.3 }}
              >
                {/* Goal header */}
                <div style={{ display: "flex", alignItems: "flex-start", gap: 12, marginBottom: 14 }}>
                  <div style={{
                    width: 44, height: 44,
                    borderRadius: 12,
                    background: done ? "var(--accent-light)" : "var(--surface-2)",
                    border: `1px solid ${done ? "var(--border-accent)" : "var(--border)"}`,
                    display: "flex", alignItems: "center", justifyContent: "center",
                    fontSize: 22, flexShrink: 0,
                  }}>
                    {goal.emoji || "🎯"}
                  </div>
                  <div style={{ flex: 1, minWidth: 0 }}>
                    <div style={{ display: "flex", alignItems: "center", gap: 8, marginBottom: 2 }}>
                      <div style={{ fontSize: 15, fontWeight: 600, color: "var(--text-1)", letterSpacing: "-0.02em" }}>
                        {goal.name}
                      </div>
                      {done && (
                        <span className="badge badge-green">Completed</span>
                      )}
                    </div>
                    <div style={{ fontSize: 12, color: "var(--text-3)" }}>
                      {estimateMonths(goal.currentAmount, goal.targetAmount)}
                    </div>
                  </div>
                  <button
                    onClick={() => setDeleteTarget(goal.id)}
                    style={{
                      background: "none", border: "none", cursor: "pointer",
                      padding: 4, color: "var(--text-3)", borderRadius: 6,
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

                {/* Progress */}
                <div style={{ marginBottom: 12 }}>
                  <div style={{ display: "flex", justifyContent: "space-between", marginBottom: 6 }}>
                    <span style={{ fontSize: 12, color: "var(--text-3)" }}>
                      ₹{goal.currentAmount?.toLocaleString("en-IN")} saved
                    </span>
                    <span style={{ fontSize: 12, fontWeight: 600, color: done ? "var(--accent)" : "var(--text-2)" }}>
                      {pct}% · ₹{goal.targetAmount?.toLocaleString("en-IN")} target
                    </span>
                  </div>
                  <div className="progress-bar" style={{ height: 6 }}>
                    <div
                      className="progress-bar-fill"
                      style={{
                        width: `${pct}%`,
                        background: done ? "var(--accent)" : pct >= 75 ? "var(--accent-2)" : "var(--accent-dim)",
                      }}
                    />
                  </div>
                </div>

                {/* Add funds */}
                {addingTo === goal.id ? (
                  <div style={{ display: "flex", gap: 6 }}>
                    <input
                      className="input"
                      type="number"
                      placeholder="Amount to add (₹)"
                      value={addAmount}
                      onChange={e => setAddAmount(e.target.value)}
                      autoFocus
                      style={{ flex: 1 }}
                    />
                    <button
                      className="btn btn-primary btn-sm"
                      disabled={!addAmount || updateGoalMutation.isPending}
                      onClick={() => {
                        if (!addAmount) return;
                        updateGoalMutation.mutate({
                          id: goal.id,
                          currentAmount: (goal.currentAmount || 0) + parseFloat(addAmount),
                        });
                      }}
                    >
                      Add
                    </button>
                    <button className="btn btn-ghost btn-sm" onClick={() => { setAddingTo(null); setAddAmount(""); }}>
                      Cancel
                    </button>
                  </div>
                ) : (
                  <button
                    className="btn btn-secondary btn-sm"
                    onClick={() => setAddingTo(goal.id)}
                    disabled={done}
                    style={{ opacity: done ? 0.5 : 1 }}
                  >
                    + Add funds
                  </button>
                )}
              </motion.div>
            );
          })}
        </div>
      )}

      <ConfirmModal
        open={!!deleteTarget}
        title="Delete Goal"
        message="Delete this savings goal? Your progress will be lost and cannot be recovered."
        confirmLabel="Delete Goal"
        variant="danger"
        loading={deleteGoalMutation.isPending}
        onConfirm={() => {
          if (deleteTarget) deleteGoalMutation.mutate(deleteTarget);
          setDeleteTarget(null);
        }}
        onCancel={() => setDeleteTarget(null)}
      />

      {/* Add goal modal */}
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
              <div className="modal-title">New Savings Goal</div>
              <div style={{ display: "flex", flexDirection: "column", gap: 12 }}>
                {/* Emoji picker */}
                <div>
                  <div style={{ fontSize: 11, color: "var(--text-3)", marginBottom: 7, letterSpacing: "0.04em", textTransform: "uppercase", fontWeight: 500 }}>Icon</div>
                  <div style={{ display: "flex", flexWrap: "wrap", gap: 6 }}>
                    {EMOJIS.map(e => (
                      <button
                        key={e}
                        onClick={() => setFormData(p => ({ ...p, emoji: e }))}
                        style={{
                          width: 36, height: 36, fontSize: 18, borderRadius: 8,
                          background: formData.emoji === e ? "var(--accent-light)" : "var(--surface-2)",
                          border: formData.emoji === e ? "1px solid var(--border-accent)" : "1px solid var(--border)",
                          cursor: "pointer", display: "flex", alignItems: "center", justifyContent: "center",
                          transition: "all 0.15s",
                        }}
                      >
                        {e}
                      </button>
                    ))}
                  </div>
                </div>

                <input
                  className="input"
                  placeholder="Goal name (e.g. MacBook Air, Goa Trip)"
                  value={formData.name}
                  onChange={e => setFormData(p => ({ ...p, name: e.target.value }))}
                  autoFocus
                />
                <input
                  className="input"
                  type="number"
                  placeholder="Target amount (₹)"
                  value={formData.targetAmount}
                  onChange={e => setFormData(p => ({ ...p, targetAmount: e.target.value }))}
                />
                <input
                  className="input"
                  type="number"
                  placeholder="Already saved (₹) — optional"
                  value={formData.currentAmount === "0" ? "" : formData.currentAmount}
                  onChange={e => setFormData(p => ({ ...p, currentAmount: e.target.value || "0" }))}
                />
                <input
                  className="input"
                  type="date"
                  placeholder="Target date (optional)"
                  value={formData.targetDate}
                  onChange={e => setFormData(p => ({ ...p, targetDate: e.target.value }))}
                />

                <div style={{ display: "flex", gap: 8, marginTop: 4 }}>
                  <button className="btn btn-secondary" style={{ flex: 1 }} onClick={() => setShowForm(false)}>
                    Cancel
                  </button>
                  <button
                    className="btn btn-primary"
                    style={{ flex: 1 }}
                    disabled={!formData.name || !formData.targetAmount || addGoalMutation.isPending}
                    onClick={() => addGoalMutation.mutate({
                      name: formData.name,
                      emoji: formData.emoji,
                      targetAmount: parseFloat(formData.targetAmount),
                      currentAmount: parseFloat(formData.currentAmount || "0"),
                      targetDate: formData.targetDate || undefined,
                    })}
                  >
                    {addGoalMutation.isPending ? "Creating…" : "Create Goal"}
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
