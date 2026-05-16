import { useQuery } from "@tanstack/react-query";
import { authClient } from "../lib/auth";
import { api } from "../lib/api";
import { motion } from "framer-motion";

const CATEGORY_ICONS: Record<string, string> = {
  "Food & Dining":  "🍜",
  "Shopping":       "🛍️",
  "Transport":      "🚗",
  "Entertainment":  "🎮",
  "Subscriptions":  "📦",
  "Health":         "💊",
  "Others":         "💳",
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

function getGreeting(name?: string) {
  const h = new Date().getHours();
  const g = h < 12 ? "Good morning" : h < 17 ? "Good afternoon" : "Good evening";
  return `${g}, ${name?.split(" ")[0] || "there"}`;
}

function formatINR(amount: number) {
  return "₹" + Math.abs(amount).toLocaleString("en-IN");
}

function formatDate(dateStr: string) {
  const d = new Date(dateStr);
  const diff = Math.floor((Date.now() - d.getTime()) / 86400000);
  if (diff === 0) return "Today";
  if (diff === 1) return "Yesterday";
  return d.toLocaleDateString("en-IN", { month: "short", day: "numeric" });
}

function StatCard({ label, value, sub, icon, color, delay = 0 }: {
  label: string; value: string; sub?: string; icon?: string; color?: string; delay?: number;
}) {
  return (
    <motion.div
      className="stat-card"
      initial={{ opacity: 0, y: 12 }}
      animate={{ opacity: 1, y: 0 }}
      transition={{ duration: 0.35, delay }}
    >
      {icon && <div className="stat-card-icon">{icon}</div>}
      <div className="stat-card-label">{label}</div>
      <div className="stat-card-value" style={color ? { color } : undefined}>{value}</div>
      {sub && <div className="stat-card-sub">{sub}</div>}
    </motion.div>
  );
}

function SkeletonBlock({ h = 60, w = "100%" }: { h?: number; w?: string }) {
  return <div className="skeleton" style={{ height: h, width: w, borderRadius: 10 }} />;
}

export default function DashboardPage() {
  const { data: session } = authClient.useSession();
  const user = session?.user;

  const { data: txData, isLoading: txLoading } = useQuery({
    queryKey: ["transactions"],
    queryFn: async () => (await api.transactions.$get()).json(),
  });

  const { data: goalsData, isLoading: goalsLoading } = useQuery({
    queryKey: ["goals"],
    queryFn: async () => (await api.goals.$get()).json(),
  });

  const { data: subsData, isLoading: subsLoading } = useQuery({
    queryKey: ["subscriptions"],
    queryFn: async () => (await api.subscriptions.$get()).json(),
  });

  const transactions = (txData as any)?.transactions ?? [];
  const goals = (goalsData as any)?.goals ?? [];
  const subscriptions = ((subsData as any)?.subscriptions ?? []).filter((s: any) => s.isActive);

  // Compute stats from real data
  const now = new Date();
  const thisMonth = transactions.filter((t: any) => {
    const d = new Date(t.date || t.createdAt);
    return d.getMonth() === now.getMonth() && d.getFullYear() === now.getFullYear();
  });

  const totalSpent = thisMonth.reduce((sum: number, t: any) => sum + (t.amount || 0), 0);
  const totalSubs = subscriptions.reduce((sum: number, s: any) => sum + (s.amount || 0), 0);

  // Category breakdown for this month
  const catMap: Record<string, number> = {};
  thisMonth.forEach((t: any) => {
    const cat = t.category || "Others";
    catMap[cat] = (catMap[cat] || 0) + (t.amount || 0);
  });
  const categories = Object.entries(catMap)
    .map(([name, amount]) => ({ name, amount }))
    .sort((a, b) => b.amount - a.amount)
    .slice(0, 6);
  const maxCatAmount = categories[0]?.amount || 1;

  // Recent transactions (latest 5)
  const recent = [...transactions]
    .sort((a: any, b: any) => new Date(b.date || b.createdAt).getTime() - new Date(a.date || a.createdAt).getTime())
    .slice(0, 5);

  // Upcoming subscriptions (next 30 days)
  const upcomingSubs = subscriptions.slice(0, 4);

  // Goals progress
  const activeGoals = goals.slice(0, 3);
  const goalPct = activeGoals.length > 0
    ? Math.round(activeGoals.reduce((sum: number, g: any) => {
        const pct = g.targetAmount > 0 ? (g.currentAmount / g.targetAmount) * 100 : 0;
        return sum + pct;
      }, 0) / activeGoals.length)
    : 0;

  const dateStr = now.toLocaleDateString("en-IN", { weekday: "long", month: "long", day: "numeric" });

  return (
    <div className="page-content page-enter">
      {/* Greeting */}
      <motion.div
        className="greeting-block"
        initial={{ opacity: 0, y: -8 }}
        animate={{ opacity: 1, y: 0 }}
        transition={{ duration: 0.4 }}
      >
        <div className="greeting-text">{getGreeting(user?.name)}</div>
        <div className="greeting-date">{dateStr}</div>
      </motion.div>

      {/* Stat Cards */}
      <div className="stat-grid">
        {txLoading ? (
          <>
            <SkeletonBlock h={96} />
            <SkeletonBlock h={96} />
            <SkeletonBlock h={96} />
            <SkeletonBlock h={96} />
          </>
        ) : (
          <>
            <StatCard
              label="Spent This Month"
              value={formatINR(totalSpent)}
              sub={`${thisMonth.length} transactions`}
              icon="💸"
              color="var(--red)"
              delay={0.05}
            />
            <StatCard
              label="Monthly Subscriptions"
              value={formatINR(totalSubs)}
              sub={`${subscriptions.length} active`}
              icon="📦"
              color="var(--purple)"
              delay={0.1}
            />
            <StatCard
              label="Active Goals"
              value={`${activeGoals.length}`}
              sub={`${goalPct}% avg progress`}
              icon="🎯"
              color="var(--accent)"
              delay={0.15}
            />
            <StatCard
              label="Total Transactions"
              value={`${transactions.length}`}
              sub="all time"
              icon="📊"
              delay={0.2}
            />
          </>
        )}
      </div>

      {/* Two-col: Categories + Recent Transactions */}
      <div className="dash-grid-2">
        {/* Spending by Category */}
        <motion.div
          className="card"
          initial={{ opacity: 0, y: 12 }}
          animate={{ opacity: 1, y: 0 }}
          transition={{ delay: 0.25, duration: 0.35 }}
        >
          <div className="section-header">
            <span className="section-title">Spending by Category</span>
            <span className="text-muted" style={{ fontSize: 11 }}>{now.toLocaleDateString("en-IN", { month: "long" })}</span>
          </div>
          {txLoading ? (
            <div style={{ display: "flex", flexDirection: "column", gap: 10 }}>
              {[...Array(4)].map((_, i) => <SkeletonBlock key={i} h={24} />)}
            </div>
          ) : categories.length > 0 ? (
            categories.map(({ name, amount }) => (
              <div key={name} className="category-bar-row">
                <div className="category-bar-label">
                  <span>{CATEGORY_ICONS[name] || "💳"}</span>
                  <span style={{ fontSize: 12, color: "var(--text-2)" }}>{name.split(" ")[0]}</span>
                </div>
                <div className="category-bar-track">
                  <div
                    className="category-bar-fill"
                    style={{
                      width: `${(amount / maxCatAmount) * 100}%`,
                      background: CATEGORY_COLORS[name] || "var(--accent)",
                    }}
                  />
                </div>
                <div className="category-bar-amount font-mono">{formatINR(amount)}</div>
              </div>
            ))
          ) : (
            <div className="empty-state" style={{ padding: "24px 0" }}>
              <div className="empty-state-icon">📊</div>
              <div className="empty-state-text">No spending data yet</div>
            </div>
          )}
        </motion.div>

        {/* Recent Transactions */}
        <motion.div
          className="card"
          initial={{ opacity: 0, y: 12 }}
          animate={{ opacity: 1, y: 0 }}
          transition={{ delay: 0.3, duration: 0.35 }}
        >
          <div className="section-header">
            <span className="section-title">Recent Transactions</span>
            <button className="section-action" onClick={() => window.location.href = "/transactions"}>View all</button>
          </div>
          {txLoading ? (
            <div style={{ display: "flex", flexDirection: "column", gap: 10 }}>
              {[...Array(4)].map((_, i) => <SkeletonBlock key={i} h={40} />)}
            </div>
          ) : recent.length > 0 ? (
            recent.map((tx: any) => (
              <div key={tx.id} className="list-item">
                <div className="list-icon">
                  {CATEGORY_ICONS[tx.category] || "💳"}
                </div>
                <div className="list-label">
                  <div className="list-label-primary">{tx.description}</div>
                  <div className="list-label-secondary">{formatDate(tx.date || tx.createdAt)}</div>
                </div>
                <div className="list-amount negative">{formatINR(tx.amount)}</div>
              </div>
            ))
          ) : (
            <div className="empty-state" style={{ padding: "24px 0" }}>
              <div className="empty-state-icon">💳</div>
              <div className="empty-state-text">No transactions yet</div>
            </div>
          )}
        </motion.div>
      </div>

      {/* Two-col: Subscriptions + Goals */}
      <div className="dash-grid-2">
        {/* Subscriptions */}
        <motion.div
          className="card"
          initial={{ opacity: 0, y: 12 }}
          animate={{ opacity: 1, y: 0 }}
          transition={{ delay: 0.35, duration: 0.35 }}
        >
          <div className="section-header">
            <span className="section-title">Active Subscriptions</span>
            <button className="section-action" onClick={() => window.location.href = "/subscriptions"}>View all</button>
          </div>
          {subsLoading ? (
            <div style={{ display: "flex", flexDirection: "column", gap: 10 }}>
              {[...Array(3)].map((_, i) => <SkeletonBlock key={i} h={40} />)}
            </div>
          ) : upcomingSubs.length > 0 ? (
            upcomingSubs.map((sub: any) => (
              <div key={sub.id} className="list-item">
                <div className="list-icon">{sub.icon || "📦"}</div>
                <div className="list-label">
                  <div className="list-label-primary">{sub.name}</div>
                  <div className="list-label-secondary">
                    {sub.renewalDate ? `Renews ${sub.renewalDate}` : "Active"}
                  </div>
                </div>
                <div className="list-amount" style={{ color: "var(--purple)" }}>{formatINR(sub.amount)}/mo</div>
              </div>
            ))
          ) : (
            <div className="empty-state" style={{ padding: "24px 0" }}>
              <div className="empty-state-icon">📦</div>
              <div className="empty-state-text">No subscriptions tracked</div>
            </div>
          )}
          {upcomingSubs.length > 0 && (
            <div style={{
              marginTop: 14, paddingTop: 12,
              borderTop: "1px solid var(--border)",
              display: "flex", justifyContent: "space-between", alignItems: "center",
            }}>
              <span style={{ fontSize: 12, color: "var(--text-3)" }}>Monthly total</span>
              <span style={{ fontSize: 14, fontWeight: 600, color: "var(--text-1)", letterSpacing: "-0.02em" }}>
                {formatINR(totalSubs)}
              </span>
            </div>
          )}
        </motion.div>

        {/* Goals */}
        <motion.div
          className="card"
          initial={{ opacity: 0, y: 12 }}
          animate={{ opacity: 1, y: 0 }}
          transition={{ delay: 0.4, duration: 0.35 }}
        >
          <div className="section-header">
            <span className="section-title">Savings Goals</span>
            <button className="section-action" onClick={() => window.location.href = "/goals"}>View all</button>
          </div>
          {goalsLoading ? (
            <div style={{ display: "flex", flexDirection: "column", gap: 14 }}>
              {[...Array(2)].map((_, i) => <SkeletonBlock key={i} h={56} />)}
            </div>
          ) : activeGoals.length > 0 ? (
            activeGoals.map((goal: any) => {
              const pct = goal.targetAmount > 0
                ? Math.min(100, Math.round((goal.currentAmount / goal.targetAmount) * 100))
                : 0;
              return (
                <div key={goal.id} style={{ padding: "10px 0", borderBottom: "1px solid var(--border)" }}>
                  <div style={{ display: "flex", justifyContent: "space-between", alignItems: "center", marginBottom: 8 }}>
                    <div style={{ display: "flex", alignItems: "center", gap: 8 }}>
                      <span style={{ fontSize: 18 }}>{goal.emoji || "🎯"}</span>
                      <div>
                        <div style={{ fontSize: 13, fontWeight: 500, color: "var(--text-1)", letterSpacing: "-0.01em" }}>
                          {goal.name}
                        </div>
                        <div style={{ fontSize: 11, color: "var(--text-3)", marginTop: 1 }}>
                          {formatINR(goal.currentAmount)} of {formatINR(goal.targetAmount)}
                        </div>
                      </div>
                    </div>
                    <div style={{ fontSize: 13, fontWeight: 600, color: pct >= 100 ? "var(--accent)" : "var(--text-2)" }}>
                      {pct}%
                    </div>
                  </div>
                  <div className="progress-bar">
                    <div
                      className="progress-bar-fill"
                      style={{
                        width: `${pct}%`,
                        background: pct >= 100 ? "var(--accent)" : pct >= 75 ? "var(--accent-2)" : "var(--accent-dim)",
                      }}
                    />
                  </div>
                </div>
              );
            })
          ) : (
            <div className="empty-state" style={{ padding: "24px 0" }}>
              <div className="empty-state-icon">🎯</div>
              <div className="empty-state-text">No goals set yet</div>
            </div>
          )}
          {activeGoals.length === 0 && (
            <button
              className="btn btn-secondary w-full mt-3"
              style={{ marginTop: 12 }}
              onClick={() => window.location.href = "/goals"}
            >
              + Create a goal
            </button>
          )}
        </motion.div>
      </div>
    </div>
  );
}
