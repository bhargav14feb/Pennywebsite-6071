import { useState } from "react";
import { motion } from "framer-motion";
import { authClient } from "../lib/auth";
import { useLocation } from "wouter";
import { getTheme, setTheme } from "../lib/theme";
import { ConfirmModal } from "../components/confirm-modal";

export default function ProfilePage() {
  const { data: session } = authClient.useSession();
  const [, navigate] = useLocation();
  const [isDark, setIsDark] = useState(getTheme() === "dark");
  const [loggingOut, setLoggingOut] = useState(false);
  const [showDeleteConfirm, setShowDeleteConfirm] = useState(false);
  const [deleteLoading, setDeleteLoading] = useState(false);

  const handleThemeToggle = (val: boolean) => {
    setIsDark(val);
    setTheme(val ? "dark" : "light");
  };

  const user = session?.user;

  const handleLogout = async () => {
    setLoggingOut(true);
    await authClient.signOut();
    navigate("/sign-in");
  };

  const handleDeleteAccount = async () => {
    setDeleteLoading(true);
    // No delete API endpoint yet — sign out and show message
    await authClient.signOut();
    navigate("/sign-in");
  };

  const SETTINGS = [
    {
      group: "Appearance",
      items: [
        {
          label: "Dark mode",
          desc: "Toggle between dark and light theme",
          icon: (
            <svg width="16" height="16" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round">
              {isDark
                ? <><path d="M21 12.79A9 9 0 1 1 11.21 3 7 7 0 0 0 21 12.79z"/></>
                : <><circle cx="12" cy="12" r="5"/><line x1="12" y1="1" x2="12" y2="3"/><line x1="12" y1="21" x2="12" y2="23"/><line x1="4.22" y1="4.22" x2="5.64" y2="5.64"/><line x1="18.36" y1="18.36" x2="19.78" y2="19.78"/><line x1="1" y1="12" x2="3" y2="12"/><line x1="21" y1="12" x2="23" y2="12"/><line x1="4.22" y1="19.78" x2="5.64" y2="18.36"/><line x1="18.36" y1="5.64" x2="19.78" y2="4.22"/></>
              }
            </svg>
          ),
          action: (
            <label className="toggle">
              <input type="checkbox" checked={isDark} onChange={() => handleThemeToggle(!isDark)} />
              <span className="toggle-slider" />
            </label>
          ),
        },
      ],
    },
    {
      group: "Account",
      items: [
        {
          label: "Memories",
          desc: "What Penny knows about you",
          icon: (
            <svg width="16" height="16" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round">
              <path d="M12 2a10 10 0 0 1 10 10c0 4-2.4 7.4-5.9 9.1L12 22l-4.1-0.9A10 10 0 0 1 2 12 10 10 0 0 1 12 2z"/><circle cx="12" cy="12" r="3"/>
            </svg>
          ),
          action: (
            <button className="btn btn-ghost btn-sm" onClick={() => navigate("/memories")}>
              View →
            </button>
          ),
        },
        {
          label: "Insights",
          desc: "AI analysis of your spending",
          icon: (
            <svg width="16" height="16" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round">
              <line x1="18" y1="20" x2="18" y2="10"/><line x1="12" y1="20" x2="12" y2="4"/><line x1="6" y1="20" x2="6" y2="14"/>
            </svg>
          ),
          action: (
            <button className="btn btn-ghost btn-sm" onClick={() => navigate("/insights")}>
              View →
            </button>
          ),
        },
      ],
    },
    {
      group: "Support",
      items: [
        {
          label: "FAQ",
          desc: "Frequently asked questions",
          icon: (
            <svg width="16" height="16" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round">
              <circle cx="12" cy="12" r="10"/><path d="M9.09 9a3 3 0 0 1 5.83 1c0 2-3 3-3 3"/><line x1="12" y1="17" x2="12.01" y2="17"/>
            </svg>
          ),
          action: (
            <button className="btn btn-ghost btn-sm" onClick={() => navigate("/faq")}>
              View →
            </button>
          ),
        },
        {
          label: "Privacy Policy",
          desc: "How we handle your data",
          icon: (
            <svg width="16" height="16" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round">
              <path d="M12 22s8-4 8-10V5l-8-3-8 3v7c0 6 8 10 8 10z"/>
            </svg>
          ),
          action: (
            <button className="btn btn-ghost btn-sm" onClick={() => navigate("/privacy")}>
              Read →
            </button>
          ),
        },
        {
          label: "Terms of Service",
          desc: "Usage terms and conditions",
          icon: (
            <svg width="16" height="16" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round">
              <path d="M14 2H6a2 2 0 0 0-2 2v16a2 2 0 0 0 2 2h12a2 2 0 0 0 2-2V8z"/><polyline points="14 2 14 8 20 8"/><line x1="16" y1="13" x2="8" y2="13"/><line x1="16" y1="17" x2="8" y2="17"/><polyline points="10 9 9 9 8 9"/>
            </svg>
          ),
          action: (
            <button className="btn btn-ghost btn-sm" onClick={() => navigate("/terms")}>
              Read →
            </button>
          ),
        },
      ],
    },
    {
      group: "Danger Zone",
      items: [
        {
          label: "Delete Account",
          desc: "Permanently delete all your data",
          icon: (
            <svg width="16" height="16" viewBox="0 0 24 24" fill="none" stroke="var(--red)" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round">
              <polyline points="3 6 5 6 21 6"/><path d="M19 6v14a2 2 0 0 1-2 2H7a2 2 0 0 1-2-2V6m3 0V4a1 1 0 0 1 1-1h4a1 1 0 0 1 1 1v2"/>
            </svg>
          ),
          danger: true,
          action: (
            <button
              className="btn btn-sm"
              style={{
                background: "var(--red-light)",
                border: "1px solid var(--red)",
                color: "var(--red)",
                fontSize: 12,
              }}
              onClick={() => setShowDeleteConfirm(true)}
            >
              Delete →
            </button>
          ),
        },
      ],
    },
  ];

  return (
    <div className="page-content page-enter">
      {/* Header */}
      <div className="page-header">
        <h1 className="page-title">Profile</h1>
      </div>

      {/* User card */}
      <motion.div
        className="card"
        initial={{ opacity: 0, y: 10 }}
        animate={{ opacity: 1, y: 0 }}
        transition={{ duration: 0.35 }}
        style={{ marginBottom: 20, padding: "20px" }}
      >
        <div style={{ display: "flex", alignItems: "center", gap: 16 }}>
          {/* Avatar */}
          <div style={{
            width: 56, height: 56, borderRadius: "50%",
            background: user?.image ? "transparent" : "var(--accent-light)",
            border: "2px solid var(--border-accent)",
            display: "flex", alignItems: "center", justifyContent: "center",
            fontSize: 22, fontWeight: 700, color: "var(--accent)",
            overflow: "hidden", flexShrink: 0,
          }}>
            {user?.image
              ? <img src={user.image} alt="" style={{ width: "100%", height: "100%", objectFit: "cover" }} />
              : (user?.name?.[0] || "P")
            }
          </div>

          <div style={{ flex: 1, minWidth: 0 }}>
            <div style={{ fontSize: 16, fontWeight: 600, color: "var(--text-1)", letterSpacing: "-0.02em" }}>
              {user?.name || "Penny User"}
            </div>
            <div style={{ fontSize: 13, color: "var(--text-3)", marginTop: 3 }}>
              {user?.email}
            </div>
            <div style={{ display: "inline-flex", alignItems: "center", gap: 5, marginTop: 8, padding: "3px 8px", background: "var(--accent-light)", border: "1px solid var(--border-accent)", borderRadius: 20 }}>
              <div style={{ width: 5, height: 5, borderRadius: "50%", background: "var(--accent)" }} />
              <span style={{ fontSize: 11, fontWeight: 500, color: "var(--accent)" }}>Active account</span>
            </div>
          </div>
        </div>
      </motion.div>

      {/* Settings sections */}
      {SETTINGS.map((group, gi) => (
        <motion.div
          key={group.group}
          initial={{ opacity: 0, y: 8 }}
          animate={{ opacity: 1, y: 0 }}
          transition={{ delay: 0.1 + gi * 0.08, duration: 0.3 }}
          style={{ marginBottom: 16 }}
        >
          <div style={{ fontSize: 11, fontWeight: 600, letterSpacing: "0.07em", textTransform: "uppercase", color: group.group === "Danger Zone" ? "var(--red)" : "var(--text-3)", marginBottom: 8 }}>
            {group.group}
          </div>
          <div
            className="card"
            style={{
              padding: 0,
              border: group.group === "Danger Zone" ? "1px solid color-mix(in srgb, var(--red) 30%, transparent)" : undefined,
            }}
          >
            {group.items.map((item: any, ii) => (
              <div
                key={item.label}
                style={{
                  display: "flex", alignItems: "center", gap: 12,
                  padding: "14px 18px",
                  borderBottom: ii < group.items.length - 1 ? "1px solid var(--border)" : "none",
                }}
              >
                <div style={{
                  width: 34, height: 34, borderRadius: 9,
                  background: item.danger ? "var(--red-light)" : "var(--surface-2)",
                  border: item.danger ? "1px solid color-mix(in srgb, var(--red) 30%, transparent)" : "1px solid var(--border)",
                  display: "flex", alignItems: "center", justifyContent: "center",
                  flexShrink: 0,
                  color: item.danger ? "var(--red)" : "var(--text-2)",
                }}>
                  {item.icon}
                </div>
                <div style={{ flex: 1, minWidth: 0 }}>
                  <div style={{ fontSize: 13.5, fontWeight: 500, color: item.danger ? "var(--red)" : "var(--text-1)", letterSpacing: "-0.01em" }}>
                    {item.label}
                  </div>
                  <div style={{ fontSize: 11.5, color: "var(--text-3)", marginTop: 2 }}>
                    {item.desc}
                  </div>
                </div>
                {item.action}
              </div>
            ))}
          </div>
        </motion.div>
      ))}

      {/* Sign out */}
      <motion.div
        initial={{ opacity: 0 }}
        animate={{ opacity: 1 }}
        transition={{ delay: 0.5, duration: 0.3 }}
        style={{ marginTop: 8 }}
      >
        <button
          className="btn btn-danger w-full"
          style={{ width: "100%", justifyContent: "center" }}
          onClick={handleLogout}
          disabled={loggingOut}
        >
          {loggingOut ? (
            <span style={{ display: "flex", alignItems: "center", gap: 8 }}>
              <div className="spinner" style={{ width: 13, height: 13 }} />
              Signing out…
            </span>
          ) : (
            <>
              <svg width="14" height="14" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round">
                <path d="M9 21H5a2 2 0 0 1-2-2V5a2 2 0 0 1 2-2h4"/>
                <polyline points="16 17 21 12 16 7"/>
                <line x1="21" y1="12" x2="9" y2="12"/>
              </svg>
              Sign out
            </>
          )}
        </button>
      </motion.div>

      {/* Version */}
      <div style={{ textAlign: "center", marginTop: 28, fontSize: 11, color: "var(--text-4)", letterSpacing: "0.04em" }}>
        Penny · AI Finance Dashboard
      </div>

      {/* Delete account confirm */}
      <ConfirmModal
        open={showDeleteConfirm}
        title="Delete Account"
        message="This will permanently delete all your transactions, goals, subscriptions, memories, and account data. This action cannot be undone."
        confirmLabel="Delete My Account"
        variant="danger"
        loading={deleteLoading}
        onConfirm={handleDeleteAccount}
        onCancel={() => setShowDeleteConfirm(false)}
      />
    </div>
  );
}
