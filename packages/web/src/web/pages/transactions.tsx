import { useState } from "react";
import { motion, AnimatePresence } from "framer-motion";
import { useQuery, useMutation, useQueryClient } from "@tanstack/react-query";
import { api } from "../lib/api";
import { ConfirmModal } from "../components/confirm-modal";

const CATEGORY_ICONS: Record<string, string> = {
  "Food & Dining":  "🍜",
  "Shopping":       "🛍️",
  "Transport":      "🚗",
  "Entertainment":  "🎮",
  "Subscriptions":  "📱",
  "Health":         "💊",
  "Others":         "📌",
};

const CATEGORY_COLORS: Record<string, string> = {
  "Food & Dining":  "#E8705A",
  "Shopping":       "#7B68EE",
  "Transport":      "#6EB4E8",
  "Entertainment":  "#E8A060",
  "Subscriptions":  "#A87BE8",
  "Health":         "#6FCFA0",
  "Others":         "#8A9E90",
};

const CATEGORIES = Object.keys(CATEGORY_ICONS);

function parseNaturalInput(input: string): { amount: number; description: string } | null {
  const cleaned = input.trim();
  const match1 = cleaned.match(/^(.+?)\s+(\d+(?:\.\d+)?)$/);
  const match2 = cleaned.match(/^(\d+(?:\.\d+)?)\s+(.+)$/);
  if (match1) return { description: match1[1], amount: parseFloat(match1[2]) };
  if (match2) return { description: match2[2], amount: parseFloat(match2[1]) };
  return null;
}

function formatDate(dateStr: string) {
  const d = new Date(dateStr + "T00:00:00");
  const now = new Date();
  const diff = Math.floor((Date.now() - d.getTime()) / 86400000);
  if (diff === 0) return "Today";
  if (diff === 1) return "Yesterday";
  return d.toLocaleDateString("en-IN", { weekday: "long", month: "short", day: "numeric" });
}

export default function TransactionsPage() {
  const queryClient = useQueryClient();
  const [quickInput, setQuickInput] = useState("");
  const [showForm, setShowForm] = useState(false);
  const [search, setSearch] = useState("");
  const [formData, setFormData] = useState({ description: "", amount: "", category: "", date: "" });
  const [deleteTarget, setDeleteTarget] = useState<string | null>(null);

  const { data, isLoading } = useQuery({
    queryKey: ["transactions"],
    queryFn: async () => (await api.transactions.$get()).json(),
  });

  const addMutation = useMutation({
    mutationFn: async (tx: { description: string; amount: number; category?: string; date?: string }) =>
      (await api.transactions.$post({ json: tx })).json(),
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ["transactions"] });
      queryClient.invalidateQueries({ queryKey: ["insights"] });
    },
  });

  const deleteMutation = useMutation({
    mutationFn: async (id: string) =>
      (await api.transactions[":id"].$delete({ param: { id } })).json(),
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ["transactions"] });
      queryClient.invalidateQueries({ queryKey: ["insights"] });
    },
  });

  function handleQuickAdd() {
    const parsed = parseNaturalInput(quickInput);
    if (!parsed) {
      setFormData({ description: quickInput, amount: "", category: "", date: "" });
      setShowForm(true);
      return;
    }
    addMutation.mutate({ description: parsed.description, amount: parsed.amount });
    setQuickInput("");
  }

  function handleFormSubmit() {
    if (!formData.description || !formData.amount) return;
    addMutation.mutate({
      description: formData.description,
      amount: parseFloat(formData.amount),
      category: formData.category || undefined,
      date: formData.date || undefined,
    });
    setFormData({ description: "", amount: "", category: "", date: "" });
    setShowForm(false);
    setQuickInput("");
  }

  const transactions = (data as any)?.transactions || [];
  const filtered = transactions.filter((tx: any) =>
    tx.description?.toLowerCase().includes(search.toLowerCase()) ||
    tx.category?.toLowerCase().includes(search.toLowerCase())
  );

  // Group by date
  const grouped: Record<string, any[]> = {};
  for (const tx of filtered) {
    const key = tx.date || tx.createdAt?.slice(0, 10) || "Unknown";
    if (!grouped[key]) grouped[key] = [];
    grouped[key].push(tx);
  }
  const sortedDates = Object.keys(grouped).sort((a, b) => b.localeCompare(a));

  return (
    <div className="page-content page-enter">
      {/* Header */}
      <div className="page-header">
        <h1 className="page-title">Transactions</h1>
        <p className="page-subtitle">{transactions.length} total · AI auto-categorized</p>
      </div>

      {/* Quick add */}
      <div style={{
        background: "var(--surface)",
        border: "1px solid var(--border-accent)",
        borderRadius: 12,
        padding: "8px 8px 8px 14px",
        display: "flex", gap: 6, alignItems: "center",
        marginBottom: 10,
      }}>
        <svg width="15" height="15" viewBox="0 0 24 24" fill="none" stroke="var(--accent)" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round" style={{ flexShrink: 0 }}>
          <polygon points="12 2 15.09 8.26 22 9.27 17 14.14 18.18 21.02 12 17.77 5.82 21.02 7 14.14 2 9.27 8.91 8.26 12 2"/>
        </svg>
        <input
          value={quickInput}
          onChange={e => setQuickInput(e.target.value)}
          onKeyDown={e => { if (e.key === "Enter" && quickInput.trim()) handleQuickAdd(); }}
          placeholder='Try "pizza 299" or "uber 140"…'
          style={{
            flex: 1, background: "none", border: "none", outline: "none",
            fontSize: 13.5, color: "var(--text-1)", fontFamily: "var(--font)",
          }}
        />
        <button
          className="btn btn-primary btn-sm"
          onClick={() => { if (quickInput.trim()) handleQuickAdd(); else setShowForm(true); }}
          style={{ gap: 4 }}
        >
          <svg width="12" height="12" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2.5" strokeLinecap="round"><line x1="12" y1="5" x2="12" y2="19"/><line x1="5" y1="12" x2="19" y2="12"/></svg>
          Add
        </button>
      </div>

      {/* Search */}
      <div style={{ position: "relative", marginBottom: 20 }}>
        <svg width="14" height="14" viewBox="0 0 24 24" fill="none" stroke="var(--text-3)" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round" style={{ position: "absolute", left: 12, top: "50%", transform: "translateY(-50%)" }}>
          <circle cx="11" cy="11" r="8"/><line x1="21" y1="21" x2="16.65" y2="16.65"/>
        </svg>
        <input
          className="input"
          value={search}
          onChange={e => setSearch(e.target.value)}
          placeholder="Search transactions…"
          style={{ paddingLeft: 36 }}
        />
      </div>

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
              <div className="modal-title">Add Transaction</div>
              <div style={{ display: "flex", flexDirection: "column", gap: 10 }}>
                <input
                  className="input"
                  value={formData.description}
                  onChange={e => setFormData(p => ({ ...p, description: e.target.value }))}
                  placeholder="Description (e.g. Pizza from Zomato)"
                  autoFocus
                />
                <input
                  className="input"
                  type="number"
                  value={formData.amount}
                  onChange={e => setFormData(p => ({ ...p, amount: e.target.value }))}
                  placeholder="Amount (₹)"
                />
                <select
                  className="input"
                  value={formData.category}
                  onChange={e => setFormData(p => ({ ...p, category: e.target.value }))}
                >
                  <option value="">Auto-detect category</option>
                  {CATEGORIES.map(cat => (
                    <option key={cat} value={cat}>{CATEGORY_ICONS[cat]} {cat}</option>
                  ))}
                </select>
                <input
                  className="input"
                  type="date"
                  value={formData.date}
                  onChange={e => setFormData(p => ({ ...p, date: e.target.value }))}
                />
                <div style={{ display: "flex", gap: 8, marginTop: 4 }}>
                  <button className="btn btn-secondary" style={{ flex: 1 }} onClick={() => setShowForm(false)}>
                    Cancel
                  </button>
                  <button
                    className="btn btn-primary"
                    style={{ flex: 1 }}
                    onClick={handleFormSubmit}
                    disabled={addMutation.isPending || !formData.description || !formData.amount}
                  >
                    {addMutation.isPending ? "Adding…" : "Add Expense"}
                  </button>
                </div>
              </div>
            </motion.div>
          </motion.div>
        )}
      </AnimatePresence>

      {/* Transaction list */}
      {isLoading ? (
        <div style={{ display: "flex", flexDirection: "column", gap: 8 }}>
          {[...Array(5)].map((_, i) => (
            <div key={i} className="skeleton" style={{ height: 60, borderRadius: 12 }} />
          ))}
        </div>
      ) : filtered.length === 0 ? (
        <div className="empty-state">
          <div className="empty-state-icon">💸</div>
          <div className="empty-state-text">
            {search ? "No transactions match your search" : "No transactions yet — add one above"}
          </div>
        </div>
      ) : (
        sortedDates.map(date => (
          <div key={date} style={{ marginBottom: 20 }}>
            <div style={{
              fontSize: 11, fontWeight: 600, textTransform: "uppercase",
              letterSpacing: "0.07em", color: "var(--text-3)",
              marginBottom: 8,
            }}>
              {formatDate(date)}
            </div>
            <div style={{ display: "flex", flexDirection: "column", gap: 6 }}>
              {grouped[date].map((tx: any) => {
                const color = CATEGORY_COLORS[tx.category] || "#8A9E90";
                return (
                  <motion.div
                    key={tx.id}
                    layout
                    initial={{ opacity: 0, x: -8 }}
                    animate={{ opacity: 1, x: 0 }}
                    exit={{ opacity: 0, x: 8 }}
                    style={{
                      display: "flex", alignItems: "center", gap: 12,
                      background: "var(--surface)",
                      border: "1px solid var(--border)",
                      borderRadius: 12, padding: "11px 14px",
                      transition: "border-color 0.15s",
                    }}
                    onMouseEnter={e => (e.currentTarget.style.borderColor = "var(--border-light)")}
                    onMouseLeave={e => (e.currentTarget.style.borderColor = "var(--border)")}
                  >
                    <div style={{
                      width: 38, height: 38, borderRadius: 10, flexShrink: 0,
                      background: `${color}18`,
                      display: "flex", alignItems: "center", justifyContent: "center",
                      fontSize: 17,
                    }}>
                      {CATEGORY_ICONS[tx.category] || "📌"}
                    </div>
                    <div style={{ flex: 1, minWidth: 0 }}>
                      <div style={{
                        fontSize: 13.5, fontWeight: 500, color: "var(--text-1)",
                        letterSpacing: "-0.01em",
                        whiteSpace: "nowrap", overflow: "hidden", textOverflow: "ellipsis",
                      }}>
                        {tx.description}
                      </div>
                      <div style={{ fontSize: 11.5, color: "var(--text-3)", marginTop: 2 }}>
                        {tx.category || "Others"}
                      </div>
                    </div>
                    <div style={{ display: "flex", alignItems: "center", gap: 12 }}>
                      <span style={{ fontSize: 14, fontWeight: 600, color: "var(--text-1)", letterSpacing: "-0.02em" }}>
                        ₹{tx.amount?.toLocaleString("en-IN")}
                      </span>
                      <button
                        onClick={() => setDeleteTarget(tx.id)}
                        style={{
                          background: "none", border: "none", cursor: "pointer",
                          padding: 4, borderRadius: 6,
                          color: "var(--text-3)", display: "flex", alignItems: "center",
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
              })}
            </div>
          </div>
        ))
      )}

      <ConfirmModal
        open={!!deleteTarget}
        title="Delete Transaction"
        message="Remove this transaction? This cannot be undone."
        confirmLabel="Delete"
        variant="danger"
        loading={deleteMutation.isPending}
        onConfirm={() => {
          if (deleteTarget) deleteMutation.mutate(deleteTarget);
          setDeleteTarget(null);
        }}
        onCancel={() => setDeleteTarget(null)}
      />
    </div>
  );
}
