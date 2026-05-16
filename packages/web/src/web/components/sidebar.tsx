import { useLocation } from "wouter";
import { authClient } from "../lib/auth";
import { useQuery } from "@tanstack/react-query";

const NAV_ITEMS = [
  {
    label: "Dashboard",
    path: "/dashboard",
    icon: (
      <svg width="16" height="16" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.7" strokeLinecap="round" strokeLinejoin="round">
        <rect x="3" y="3" width="7" height="7" rx="1.5"/>
        <rect x="14" y="3" width="7" height="7" rx="1.5"/>
        <rect x="3" y="14" width="7" height="7" rx="1.5"/>
        <rect x="14" y="14" width="7" height="7" rx="1.5"/>
      </svg>
    ),
  },
  {
    label: "Penny AI",
    path: "/chat",
    accent: true,
    icon: (
      <svg width="16" height="16" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.7" strokeLinecap="round" strokeLinejoin="round">
        <path d="M12 2C6.48 2 2 6.48 2 12c0 1.82.49 3.52 1.35 5L2 22l5.24-1.32A9.95 9.95 0 0 0 12 22c5.52 0 10-4.48 10-10S17.52 2 12 2z"/>
        <path d="M8 12h.01M12 12h.01M16 12h.01" strokeWidth="2.2"/>
      </svg>
    ),
  },
  {
    label: "Transactions",
    path: "/transactions",
    icon: (
      <svg width="16" height="16" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.7" strokeLinecap="round" strokeLinejoin="round">
        <path d="M3 6h18M3 12h18M3 18h18"/>
        <circle cx="7" cy="6" r="1.5" fill="currentColor" stroke="none"/>
        <circle cx="7" cy="12" r="1.5" fill="currentColor" stroke="none"/>
        <circle cx="7" cy="18" r="1.5" fill="currentColor" stroke="none"/>
      </svg>
    ),
  },
  {
    label: "Goals",
    path: "/goals",
    icon: (
      <svg width="16" height="16" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.7" strokeLinecap="round" strokeLinejoin="round">
        <circle cx="12" cy="12" r="10"/>
        <circle cx="12" cy="12" r="6"/>
        <circle cx="12" cy="12" r="2" fill="currentColor" stroke="none"/>
      </svg>
    ),
  },
  {
    label: "Subscriptions",
    path: "/subscriptions",
    icon: (
      <svg width="16" height="16" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.7" strokeLinecap="round" strokeLinejoin="round">
        <rect x="2" y="5" width="20" height="14" rx="2"/>
        <line x1="2" y1="10" x2="22" y2="10"/>
        <line x1="6" y1="15" x2="10" y2="15" strokeWidth="1.5"/>
      </svg>
    ),
  },
  {
    label: "Insights",
    path: "/insights",
    icon: (
      <svg width="16" height="16" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.7" strokeLinecap="round" strokeLinejoin="round">
        <path d="M18 20V10M12 20V4M6 20v-6"/>
      </svg>
    ),
  },
  {
    label: "Memories",
    path: "/memories",
    icon: (
      <svg width="16" height="16" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.7" strokeLinecap="round" strokeLinejoin="round">
        <path d="M12 22C6.477 22 2 17.523 2 12S6.477 2 12 2s10 4.477 10 10-4.477 10-10 10z"/>
        <path d="M9 9a3 3 0 1 1 4.83 2.36L12 13"/>
        <circle cx="12" cy="17" r="0.5" fill="currentColor" stroke="currentColor"/>
      </svg>
    ),
  },
];

// Premium Penny logo mark — ₹ + AI glyph
export function PennyMark({ size = 24 }: { size?: number }) {
  return (
    <svg width={size} height={size} viewBox="0 0 32 32" fill="none">
      <rect width="32" height="32" rx="9" fill="var(--accent)"/>
      {/* P letterform */}
      <rect x="9" y="8" width="3.5" height="16" rx="1.75" fill="var(--bg)"/>
      <path d="M12.5 8H18a5 5 0 0 1 0 10H12.5Z" fill="var(--bg)"/>
      {/* Sparkle dot */}
      <circle cx="23" cy="9" r="2.2" fill="var(--bg)" opacity="0.5"/>
    </svg>
  );
}

export function Sidebar() {
  const [location, navigate] = useLocation();
  const { data: session } = authClient.useSession();
  const user = session?.user;

  const { data: memData } = useQuery({
    queryKey: ["memories"],
    queryFn: async () => {
      const r = await fetch("/api/memories", { credentials: "include" });
      return r.json() as Promise<{ count: number }>;
    },
    staleTime: 30000,
  });

  async function handleSignOut() {
    await authClient.signOut();
    navigate("/sign-in");
  }

  return (
    <aside className="penny-sidebar">
      {/* Logo */}
      <div className="sidebar-logo" onClick={() => navigate("/dashboard")} style={{ cursor: "pointer" }}>
        <PennyMark size={26} />
        <div>
          <span className="sidebar-logo-text">Penny</span>
          <div style={{ fontSize: 9, color: "var(--accent)", letterSpacing: "0.12em", textTransform: "uppercase", fontWeight: 600, marginTop: -2, opacity: 0.8 }}>AI Finance</div>
        </div>
      </div>

      {/* Nav */}
      <nav className="sidebar-nav">
        {NAV_ITEMS.map((item) => {
          const isActive = location === item.path ||
            (item.path !== "/dashboard" && location.startsWith(item.path));
          return (
            <button
              key={item.path}
              className={`nav-item${isActive ? " active" : ""}${item.accent ? " nav-item-accent" : ""}`}
              onClick={() => navigate(item.path)}
            >
              {item.icon}
              <span>{item.label}</span>
              {item.path === "/memories" && memData?.count != null && memData.count > 0 && (
                <span style={{
                  marginLeft: "auto",
                  background: "var(--accent-light)",
                  color: "var(--accent)",
                  fontSize: 9,
                  fontWeight: 700,
                  padding: "2px 6px",
                  borderRadius: 20,
                  letterSpacing: "0.03em",
                }}>
                  {memData.count}
                </span>
              )}
              {item.accent && isActive && (
                <span style={{
                  marginLeft: "auto",
                  width: 5,
                  height: 5,
                  borderRadius: "50%",
                  background: "var(--accent)",
                  boxShadow: "0 0 6px var(--accent)",
                  animation: "pulse 2s infinite",
                }} />
              )}
            </button>
          );
        })}
      </nav>

      {/* Footer */}
      <div className="sidebar-footer">
        {user ? (
          <>
            <div
              className={`sidebar-user${location === "/profile" ? " active" : ""}`}
              onClick={() => navigate("/profile")}
              style={{ cursor: "pointer" }}
              title="Profile & Settings"
            >
              <div className="sidebar-avatar">
                {user.image
                  ? <img src={user.image} alt={user.name || ""} style={{ width: "100%", height: "100%", objectFit: "cover", borderRadius: "50%" }} />
                  : <span>{user.name?.[0]?.toUpperCase() || "U"}</span>
                }
              </div>
              <div className="sidebar-user-info">
                <div className="sidebar-user-name">{user.name}</div>
                <div className="sidebar-user-email">{user.email}</div>
              </div>
              <button
                onClick={(e) => { e.stopPropagation(); handleSignOut(); }}
                style={{
                  background: "none", border: "none", cursor: "pointer",
                  color: "var(--text-3)", padding: "4px",
                  display: "flex", alignItems: "center", flexShrink: 0,
                  borderRadius: 6, transition: "color 0.15s",
                }}
                title="Sign out"
                onMouseEnter={e => e.currentTarget.style.color = "var(--red)"}
                onMouseLeave={e => e.currentTarget.style.color = "var(--text-3)"}
              >
                <svg width="13" height="13" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round">
                  <path d="M9 21H5a2 2 0 0 1-2-2V5a2 2 0 0 1 2-2h4"/>
                  <polyline points="16 17 21 12 16 7"/>
                  <line x1="21" y1="12" x2="9" y2="12"/>
                </svg>
              </button>
            </div>
            <div style={{ textAlign: "center", fontSize: 10, color: "var(--text-4)", marginTop: 8, letterSpacing: "0.04em" }}>
              v1.0 · AI-powered
            </div>
          </>
        ) : null}
      </div>
    </aside>
  );
}
