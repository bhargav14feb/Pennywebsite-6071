import { useState } from "react";
import { useQuery, useMutation, useQueryClient } from "@tanstack/react-query";
import { motion, AnimatePresence } from "framer-motion";
import { authClient } from "../lib/auth";
import { ConfirmModal } from "../components/confirm-modal";

const CATEGORY_COLORS: Record<string, string> = {
  spending:   "var(--red)",
  goal:       "var(--accent)",
  habit:      "var(--blue)",
  insight:    "var(--orange)",
  preference: "var(--purple)",
  general:    "var(--text-3)",
};

const CATEGORY_ICONS: Record<string, string> = {
  spending:   "💸",
  goal:       "🎯",
  habit:      "🔄",
  insight:    "💡",
  preference: "⚙️",
  general:    "🧠",
};

interface Memory {
  id: string;
  content: string;
  category: string;
  isPinned: boolean;
  source: string;
  createdAt: string | null;
}

async function apiMemories(): Promise<{ memories: Memory[]; count: number }> {
  const r = await fetch("/api/memories", { credentials: "include" });
  if (!r.ok) throw new Error("Failed to load memories");
  return r.json();
}

export default function MemoriesPage() {
  const { data: session } = authClient.useSession();
  const user = session?.user;
  const qc = useQueryClient();

  const [editingId, setEditingId] = useState<string | null>(null);
  const [editContent, setEditContent] = useState("");
  const [newContent, setNewContent] = useState("");
  const [newCategory, setNewCategory] = useState("general");
  const [showAddForm, setShowAddForm] = useState(false);
  const [deleteTarget, setDeleteTarget] = useState<string | null>(null);

  const { data, isLoading } = useQuery({
    queryKey: ["memories"],
    queryFn: apiMemories,
  });

  const deleteMem = useMutation({
    mutationFn: async (id: string) => {
      const r = await fetch(`/api/memories/${id}`, {
        method: "DELETE",
        credentials: "include",
      });
      if (!r.ok) throw new Error("Delete failed");
    },
    onSuccess: () => qc.invalidateQueries({ queryKey: ["memories"] }),
  });

  const pinMem = useMutation({
    mutationFn: async ({ id, isPinned }: { id: string; isPinned: boolean }) => {
      const r = await fetch(`/api/memories/${id}`, {
        method: "PATCH",
        headers: { "Content-Type": "application/json" },
        credentials: "include",
        body: JSON.stringify({ isPinned }),
      });
      if (!r.ok) throw new Error("Update failed");
    },
    onSuccess: () => qc.invalidateQueries({ queryKey: ["memories"] }),
  });

  const editMem = useMutation({
    mutationFn: async ({ id, content }: { id: string; content: string }) => {
      const r = await fetch(`/api/memories/${id}`, {
        method: "PATCH",
        headers: { "Content-Type": "application/json" },
        credentials: "include",
        body: JSON.stringify({ content }),
      });
      if (!r.ok) throw new Error("Update failed");
    },
    onSuccess: () => {
      qc.invalidateQueries({ queryKey: ["memories"] });
      setEditingId(null);
    },
  });

  const addMem = useMutation({
    mutationFn: async ({ content, category }: { content: string; category: string }) => {
      const r = await fetch("/api/memories", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        credentials: "include",
        body: JSON.stringify({ content, category }),
      });
      if (!r.ok) throw new Error("Add failed");
    },
    onSuccess: () => {
      qc.invalidateQueries({ queryKey: ["memories"] });
      setNewContent("");
      setShowAddForm(false);
    },
  });

  const memories = data?.memories ?? [];
  const pinned = memories.filter((m) => m.isPinned);
  const unpinned = memories.filter((m) => !m.isPinned);

  return (
    <div className="page-content page-enter">
      {/* Header */}
      <div className="page-header" style={{ display: "flex", justifyContent: "space-between", alignItems: "flex-start" }}>
        <div>
          <div style={{ display: "flex", alignItems: "center", gap: 10, marginBottom: 6 }}>
            <span style={{ fontSize: 20 }}>🧠</span>
            <h1 className="page-title">Penny's Memory</h1>
          </div>
          <p className="page-subtitle">
            What Penny knows about {user?.name?.split(" ")[0] || "you"} — {data?.count ?? 0} memories stored.
          </p>
        </div>
        <button
          className="btn-primary"
          style={{ flexShrink: 0, marginTop: 4 }}
          onClick={() => setShowAddForm(true)}
        >
          + Add Memory
        </button>
      </div>

      {/* Add memory form */}
      <AnimatePresence>
        {showAddForm && (
          <motion.div
            initial={{ opacity: 0, y: -10 }}
            animate={{ opacity: 1, y: 0 }}
            exit={{ opacity: 0, y: -10 }}
            style={{
              background: "var(--surface)",
              border: "1px solid var(--border-accent)",
              borderRadius: "var(--radius)",
              padding: "18px 20px",
              marginBottom: 24,
            }}
          >
            <div style={{ fontSize: 13, fontWeight: 600, color: "var(--text-1)", marginBottom: 12 }}>
              Add a memory
            </div>
            <textarea
              placeholder="e.g. My monthly income is ₹85,000"
              value={newContent}
              onChange={(e) => setNewContent(e.target.value)}
              style={{
                width: "100%",
                background: "var(--surface-2)",
                border: "1px solid var(--border)",
                borderRadius: 10,
                padding: "10px 14px",
                color: "var(--text-1)",
                fontSize: 13,
                resize: "none",
                minHeight: 70,
                boxSizing: "border-box",
              }}
            />
            <div style={{ display: "flex", gap: 10, marginTop: 10, alignItems: "center" }}>
              <select
                value={newCategory}
                onChange={(e) => setNewCategory(e.target.value)}
                style={{
                  background: "var(--surface-2)",
                  border: "1px solid var(--border)",
                  borderRadius: 8,
                  padding: "6px 10px",
                  color: "var(--text-2)",
                  fontSize: 12,
                  flex: 1,
                }}
              >
                {["general", "goal", "habit", "spending", "preference", "insight"].map((c) => (
                  <option key={c} value={c}>{CATEGORY_ICONS[c]} {c}</option>
                ))}
              </select>
              <button
                className="btn-primary"
                style={{ fontSize: 13, padding: "7px 16px" }}
                disabled={!newContent.trim() || addMem.isPending}
                onClick={() => addMem.mutate({ content: newContent.trim(), category: newCategory })}
              >
                {addMem.isPending ? "Saving…" : "Save"}
              </button>
              <button
                onClick={() => setShowAddForm(false)}
                style={{
                  background: "none",
                  border: "1px solid var(--border)",
                  borderRadius: 8,
                  padding: "7px 14px",
                  color: "var(--text-3)",
                  fontSize: 13,
                  cursor: "pointer",
                }}
              >
                Cancel
              </button>
            </div>
          </motion.div>
        )}
      </AnimatePresence>

      {/* Info banner */}
      <div style={{
        padding: "12px 16px",
        background: "var(--accent-pale)",
        border: "1px solid var(--border-accent)",
        borderRadius: 12,
        marginBottom: 24,
        display: "flex",
        gap: 10,
        alignItems: "center",
        fontSize: 12.5,
        color: "var(--text-2)",
      }}>
        <span>💡</span>
        <span>Penny auto-saves memories from your conversations. You can also add, edit, pin, or delete them here.</span>
      </div>

      {/* Loading */}
      {isLoading && (
        <div style={{ display: "flex", flexDirection: "column", gap: 8 }}>
          {[1,2,3].map(i => (
            <div key={i} className="skeleton" style={{ height: 70, borderRadius: 12 }} />
          ))}
        </div>
      )}

      {/* Empty state */}
      {!isLoading && memories.length === 0 && (
        <div style={{
          textAlign: "center",
          padding: "60px 20px",
          color: "var(--text-3)",
        }}>
          <div style={{ fontSize: 40, marginBottom: 12 }}>🧠</div>
          <div style={{ fontSize: 14, marginBottom: 6 }}>No memories yet</div>
          <div style={{ fontSize: 12.5 }}>Chat with Penny and she'll start remembering what matters.</div>
        </div>
      )}

      {/* Pinned memories */}
      {pinned.length > 0 && (
        <div style={{ marginBottom: 20 }}>
          <div style={{ fontSize: 10.5, fontWeight: 600, color: "var(--text-3)", letterSpacing: "0.08em", textTransform: "uppercase", marginBottom: 8 }}>
            📌 Pinned
          </div>
          <div style={{ display: "flex", flexDirection: "column", gap: 6 }}>
            {pinned.map((mem, i) => (
              <MemoryCard
                key={mem.id}
                mem={mem}
                delay={i * 0.04}
                editingId={editingId}
                editContent={editContent}
                setEditingId={setEditingId}
                setEditContent={setEditContent}
                onDelete={() => setDeleteTarget(mem.id)}
                onPin={() => pinMem.mutate({ id: mem.id, isPinned: !mem.isPinned })}
                onSaveEdit={() => editMem.mutate({ id: mem.id, content: editContent })}
                isDeleting={deleteMem.isPending}
              />
            ))}
          </div>
        </div>
      )}

      {/* All memories */}
      {unpinned.length > 0 && (
        <div>
          {pinned.length > 0 && (
            <div style={{ fontSize: 10.5, fontWeight: 600, color: "var(--text-3)", letterSpacing: "0.08em", textTransform: "uppercase", marginBottom: 8 }}>
              All memories
            </div>
          )}
          <div style={{ display: "flex", flexDirection: "column", gap: 6 }}>
            {unpinned.map((mem, i) => (
              <MemoryCard
                key={mem.id}
                mem={mem}
                delay={i * 0.04}
                editingId={editingId}
                editContent={editContent}
                setEditingId={setEditingId}
                setEditContent={setEditContent}
                onDelete={() => setDeleteTarget(mem.id)}
                onPin={() => pinMem.mutate({ id: mem.id, isPinned: !mem.isPinned })}
                onSaveEdit={() => editMem.mutate({ id: mem.id, content: editContent })}
                isDeleting={deleteMem.isPending}
              />
            ))}
          </div>
        </div>
      )}
      <ConfirmModal
        open={!!deleteTarget}
        title="Delete Memory"
        message="Remove this memory? Penny will no longer have this context when chatting with you."
        confirmLabel="Delete Memory"
        variant="danger"
        loading={deleteMem.isPending}
        onConfirm={() => {
          if (deleteTarget) deleteMem.mutate(deleteTarget);
          setDeleteTarget(null);
        }}
        onCancel={() => setDeleteTarget(null)}
      />
    </div>
  );
}

function MemoryCard({
  mem, delay,
  editingId, editContent,
  setEditingId, setEditContent,
  onDelete, onPin, onSaveEdit, isDeleting,
}: {
  mem: Memory;
  delay: number;
  editingId: string | null;
  editContent: string;
  setEditingId: (id: string | null) => void;
  setEditContent: (c: string) => void;
  onDelete: () => void;
  onPin: () => void;
  onSaveEdit: () => void;
  isDeleting: boolean;
}) {
  const isEditing = editingId === mem.id;

  return (
    <motion.div
      className="card-sm"
      initial={{ opacity: 0, y: 8 }}
      animate={{ opacity: 1, y: 0 }}
      transition={{ delay, duration: 0.25 }}
      style={{ display: "flex", alignItems: "flex-start", gap: 12, padding: "14px 16px" }}
    >
      {/* Icon */}
      <div style={{
        width: 34, height: 34,
        borderRadius: 10,
        background: "var(--surface-2)",
        border: "1px solid var(--border)",
        display: "flex", alignItems: "center", justifyContent: "center",
        fontSize: 16, flexShrink: 0,
      }}>
        {CATEGORY_ICONS[mem.category] || "🧠"}
      </div>

      {/* Content */}
      <div style={{ flex: 1, minWidth: 0 }}>
        {isEditing ? (
          <div>
            <textarea
              value={editContent}
              onChange={(e) => setEditContent(e.target.value)}
              autoFocus
              style={{
                width: "100%",
                background: "var(--surface-2)",
                border: "1px solid var(--border-accent)",
                borderRadius: 8,
                padding: "8px 10px",
                color: "var(--text-1)",
                fontSize: 13,
                resize: "none",
                minHeight: 60,
                boxSizing: "border-box",
              }}
            />
            <div style={{ display: "flex", gap: 6, marginTop: 6 }}>
              <button
                className="btn-primary"
                style={{ fontSize: 12, padding: "5px 12px" }}
                onClick={onSaveEdit}
              >
                Save
              </button>
              <button
                onClick={() => setEditingId(null)}
                style={{
                  background: "none",
                  border: "1px solid var(--border)",
                  borderRadius: 6,
                  padding: "5px 10px",
                  color: "var(--text-3)",
                  fontSize: 12,
                  cursor: "pointer",
                }}
              >
                Cancel
              </button>
            </div>
          </div>
        ) : (
          <>
            <div style={{ fontSize: 13, color: "var(--text-1)", letterSpacing: "-0.01em", lineHeight: 1.5 }}>
              {mem.content}
            </div>
            <div style={{ display: "flex", alignItems: "center", gap: 8, marginTop: 5 }}>
              <span style={{
                fontSize: 10, fontWeight: 600,
                letterSpacing: "0.05em", textTransform: "uppercase",
                color: CATEGORY_COLORS[mem.category] || "var(--text-3)",
              }}>
                {mem.category}
              </span>
              <span style={{ fontSize: 10, color: "var(--text-4)" }}>·</span>
              <span style={{ fontSize: 10.5, color: "var(--text-4)" }}>
                {mem.source === "user" ? "Added by you" : "Learned by Penny"}
              </span>
              {mem.createdAt && (
                <>
                  <span style={{ fontSize: 10, color: "var(--text-4)" }}>·</span>
                  <span style={{ fontSize: 10.5, color: "var(--text-4)" }}>
                    {new Date(mem.createdAt).toLocaleDateString("en-IN", { day: "numeric", month: "short" })}
                  </span>
                </>
              )}
            </div>
          </>
        )}
      </div>

      {/* Actions */}
      {!isEditing && (
        <div style={{ display: "flex", gap: 2, flexShrink: 0 }}>
          {/* Pin */}
          <button
            onClick={onPin}
            title={mem.isPinned ? "Unpin" : "Pin"}
            style={{
              background: mem.isPinned ? "var(--accent-light)" : "none",
              border: "none",
              cursor: "pointer",
              color: mem.isPinned ? "var(--accent)" : "var(--text-4)",
              padding: "5px 6px",
              borderRadius: 6,
              fontSize: 13,
              transition: "all 0.15s",
            }}
          >
            📌
          </button>
          {/* Edit */}
          <button
            onClick={() => {
              setEditingId(mem.id);
              setEditContent(mem.content);
            }}
            title="Edit"
            style={{
              background: "none",
              border: "none",
              cursor: "pointer",
              color: "var(--text-4)",
              padding: "5px 6px",
              borderRadius: 6,
              display: "flex",
              alignItems: "center",
              transition: "color 0.15s",
            }}
            onMouseEnter={e => (e.currentTarget.style.color = "var(--text-2)")}
            onMouseLeave={e => (e.currentTarget.style.color = "var(--text-4)")}
          >
            <svg width="12" height="12" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round">
              <path d="M11 4H4a2 2 0 0 0-2 2v14a2 2 0 0 0 2 2h14a2 2 0 0 0 2-2v-7"/>
              <path d="M18.5 2.5a2.121 2.121 0 0 1 3 3L12 15l-4 1 1-4 9.5-9.5z"/>
            </svg>
          </button>
          {/* Delete */}
          <button
            onClick={onDelete}
            disabled={isDeleting}
            title="Delete"
            style={{
              background: "none",
              border: "none",
              cursor: "pointer",
              color: "var(--text-4)",
              padding: "5px 6px",
              borderRadius: 6,
              display: "flex",
              alignItems: "center",
              transition: "color 0.15s",
            }}
            onMouseEnter={e => (e.currentTarget.style.color = "var(--red)")}
            onMouseLeave={e => (e.currentTarget.style.color = "var(--text-4)")}
          >
            <svg width="12" height="12" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round">
              <polyline points="3 6 5 6 21 6"/>
              <path d="M19 6l-1 14a2 2 0 0 1-2 2H8a2 2 0 0 1-2-2L5 6"/>
              <path d="M10 11v6M14 11v6"/>
              <path d="M9 6V4a1 1 0 0 1 1-1h4a1 1 0 0 1 1 1v2"/>
            </svg>
          </button>
        </div>
      )}
    </motion.div>
  );
}
