import { useQuery } from "@tanstack/react-query";
import { motion } from "framer-motion";

const TYPE_CONFIG = {
  warning: { color: "#E8A060", bg: "rgba(232,160,96,0.08)", label: "Watch out", icon: "⚠️" },
  info:    { color: "#6EB4E8", bg: "rgba(110,180,232,0.08)", label: "Insight",   icon: "💡" },
  tip:     { color: "#6FCFA0", bg: "rgba(111,207,160,0.08)", label: "Tip",       icon: "✨" },
  success: { color: "#6FCFA0", bg: "rgba(111,207,160,0.08)", label: "Nice work", icon: "🎉" },
};

const CATEGORY_COLORS: Record<string, string> = {
  "Food & Dining": "#E8705A",
  "Shopping":      "#7B68EE",
  "Transport":     "#6EB4E8",
  "Entertainment": "#E8A060",
  "Subscriptions": "#A87BE8",
  "Health":        "#6FCFA0",
  "Others":        "#8A9E90",
};

export default function InsightsPage() {
  const { data, isLoading, error } = useQuery({
    queryKey: ["insights"],
    queryFn: async () => {
      const res = await fetch("/api/insights", { credentials: "include" });
      if (!res.ok) throw new Error("Failed to fetch insights");
      return res.json();
    },
  });

  const insights = data?.insights || [];
  const summary = data?.summary;
  const categoryTotals: Record<string, number> = summary?.categoryTotals || {};
  const topCategory = summary?.topCategory || null;
  const totalSpent: number = summary?.totalSpent || 0;
  const percentChange: number = summary?.percentChange ?? null;

  const sortedCategories = Object.entries(categoryTotals)
    .sort(([, a], [, b]) => (b as number) - (a as number))
    .slice(0, 5);

  const maxCatAmount = sortedCategories[0]?.[1] as number || 1;

  return (
    <div className="page-content page-enter">
      {/* Header */}
      <div className="page-header">
        <h1 className="page-title">Insights</h1>
        <p className="page-subtitle">AI-powered analysis of your financial patterns</p>
      </div>

      {/* Summary stat cards */}
      {!isLoading && summary && (
        <motion.div
          initial={{ opacity: 0, y: 8 }}
          animate={{ opacity: 1, y: 0 }}
          transition={{ duration: 0.3 }}
          style={{ display: "grid", gridTemplateColumns: "repeat(3, 1fr)", gap: 10, marginBottom: 20 }}
          className="insights-stat-grid"
        >
          {/* Total spent */}
          <div className="stat-card" style={{ padding: "14px 16px" }}>
            <div style={{ fontSize: 10, fontWeight: 600, letterSpacing: "0.07em", textTransform: "uppercase", color: "var(--text-3)", marginBottom: 8 }}>
              Total Spent
            </div>
            <div style={{ fontSize: 22, fontWeight: 700, color: "var(--text-1)", letterSpacing: "-0.04em", lineHeight: 1 }}>
              ₹{totalSpent.toLocaleString("en-IN")}
            </div>
            <div style={{ fontSize: 11, color: "var(--text-4)", marginTop: 5 }}>This month</div>
          </div>

          {/* Month-over-month */}
          <div className="stat-card" style={{ padding: "14px 16px" }}>
            <div style={{ fontSize: 10, fontWeight: 600, letterSpacing: "0.07em", textTransform: "uppercase", color: "var(--text-3)", marginBottom: 8 }}>
              vs Last Month
            </div>
            <div style={{ fontSize: 22, fontWeight: 700, letterSpacing: "-0.04em", lineHeight: 1, color: percentChange === null ? "var(--text-3)" : percentChange > 0 ? "var(--red)" : "var(--accent)" }}>
              {percentChange === null
                ? "—"
                : `${percentChange > 0 ? "+" : ""}${percentChange.toFixed(1)}%`}
            </div>
            <div style={{ fontSize: 11, color: "var(--text-4)", marginTop: 5 }}>
              {percentChange === null ? "Not enough data" : percentChange > 0 ? "More spending" : "Less spending"}
            </div>
          </div>

          {/* Top category */}
          <div className="stat-card" style={{ padding: "14px 16px" }}>
            <div style={{ fontSize: 10, fontWeight: 600, letterSpacing: "0.07em", textTransform: "uppercase", color: "var(--text-3)", marginBottom: 8 }}>
              Top Category
            </div>
            <div style={{
              fontSize: 13, fontWeight: 700, color: topCategory ? (CATEGORY_COLORS[topCategory] || "var(--text-1)") : "var(--text-3)",
              letterSpacing: "-0.01em", lineHeight: 1.2,
            }}>
              {topCategory || "—"}
            </div>
            {topCategory && categoryTotals[topCategory] && (
              <div style={{ fontSize: 11, color: "var(--text-4)", marginTop: 5 }}>
                ₹{(categoryTotals[topCategory] as number).toLocaleString("en-IN")}
              </div>
            )}
          </div>
        </motion.div>
      )}

      {/* Category breakdown */}
      {!isLoading && sortedCategories.length > 0 && (
        <motion.div
          className="card"
          initial={{ opacity: 0, y: 8 }}
          animate={{ opacity: 1, y: 0 }}
          transition={{ delay: 0.1, duration: 0.3 }}
          style={{ marginBottom: 20 }}
        >
          <div style={{ fontSize: 11, fontWeight: 600, letterSpacing: "0.07em", textTransform: "uppercase", color: "var(--text-3)", marginBottom: 14 }}>
            Spending by Category
          </div>
          <div style={{ display: "flex", flexDirection: "column", gap: 10 }}>
            {sortedCategories.map(([cat, amount]) => {
              const color = CATEGORY_COLORS[cat] || "#8A9E90";
              const pct = Math.round(((amount as number) / maxCatAmount) * 100);
              return (
                <div key={cat} style={{ display: "flex", alignItems: "center", gap: 10 }}>
                  <div style={{ width: 90, fontSize: 12, color: "var(--text-2)", flexShrink: 0, overflow: "hidden", textOverflow: "ellipsis", whiteSpace: "nowrap" }}>
                    {cat}
                  </div>
                  <div style={{ flex: 1, height: 6, background: "var(--surface-2)", borderRadius: 5, overflow: "hidden" }}>
                    <motion.div
                      initial={{ width: 0 }}
                      animate={{ width: `${pct}%` }}
                      transition={{ delay: 0.2, duration: 0.7, ease: [0.16, 1, 0.3, 1] }}
                      style={{ height: "100%", background: color, borderRadius: 5 }}
                    />
                  </div>
                  <div style={{ width: 72, fontSize: 12, fontWeight: 600, color: "var(--text-2)", textAlign: "right", flexShrink: 0 }}>
                    ₹{(amount as number).toLocaleString("en-IN")}
                  </div>
                </div>
              );
            })}
          </div>
        </motion.div>
      )}

      {/* AI Insights list */}
      {isLoading ? (
        <div style={{ display: "flex", flexDirection: "column", gap: 10 }}>
          {[...Array(4)].map((_, i) => (
            <div key={i} className="skeleton" style={{ height: 100, borderRadius: 14 }} />
          ))}
        </div>
      ) : error ? (
        <div className="empty-state">
          <div className="empty-state-icon">⚠️</div>
          <div className="empty-state-text">Couldn't load insights — try refreshing</div>
        </div>
      ) : insights.length === 0 ? (
        <div className="empty-state">
          <div className="empty-state-icon">📊</div>
          <div className="empty-state-text">
            No insights yet — add some transactions and Penny will analyze your patterns
          </div>
        </div>
      ) : (
        <>
          <div style={{ fontSize: 11, fontWeight: 600, letterSpacing: "0.07em", textTransform: "uppercase", color: "var(--text-3)", marginBottom: 10 }}>
            AI Observations
          </div>
          <div style={{ display: "flex", flexDirection: "column", gap: 10 }}>
            {insights.map((insight: any, i: number) => {
              const cfg = TYPE_CONFIG[insight.type as keyof typeof TYPE_CONFIG] || TYPE_CONFIG.info;
              return (
                <motion.div
                  key={insight.id || i}
                  className="card"
                  initial={{ opacity: 0, y: 12 }}
                  animate={{ opacity: 1, y: 0 }}
                  transition={{ delay: i * 0.07, duration: 0.32 }}
                  style={{
                    position: "relative", overflow: "hidden",
                    background: `linear-gradient(135deg, var(--surface) 0%, ${cfg.bg} 100%)`,
                  }}
                >
                  {/* Top accent line */}
                  <div style={{
                    position: "absolute", top: 0, left: 0, right: 0, height: 2,
                    background: cfg.color, opacity: 0.6,
                  }} />

                  <div style={{ display: "flex", gap: 12, alignItems: "flex-start", paddingTop: 2 }}>
                    {/* Icon */}
                    <div style={{
                      width: 38, height: 38, borderRadius: 10, flexShrink: 0,
                      background: `${cfg.color}18`,
                      border: `1px solid ${cfg.color}28`,
                      display: "flex", alignItems: "center", justifyContent: "center",
                      fontSize: 17,
                    }}>
                      {cfg.icon}
                    </div>

                    <div style={{ flex: 1, minWidth: 0 }}>
                      {/* Type badge */}
                      <div style={{ display: "flex", alignItems: "center", gap: 8, marginBottom: 6 }}>
                        <span style={{
                          fontSize: 10, fontWeight: 600,
                          letterSpacing: "0.06em", textTransform: "uppercase",
                          color: cfg.color,
                        }}>
                          {cfg.label}
                        </span>
                        {insight.category && (
                          <span style={{
                            fontSize: 10, color: "var(--text-3)",
                            padding: "2px 6px", borderRadius: 4,
                            background: "var(--surface-2)",
                            border: "1px solid var(--border)",
                          }}>
                            {insight.category}
                          </span>
                        )}
                      </div>

                      {/* Title */}
                      <div style={{
                        fontSize: 14, fontWeight: 600, color: "var(--text-1)",
                        letterSpacing: "-0.015em", marginBottom: 6, lineHeight: 1.4,
                      }}>
                        {insight.title}
                      </div>

                      {/* Description */}
                      <div style={{ fontSize: 13, color: "var(--text-2)", lineHeight: 1.6, letterSpacing: "-0.005em" }}>
                        {insight.description}
                      </div>

                      {/* Action */}
                      {insight.action && (
                        <div style={{ marginTop: 10 }}>
                          <span style={{
                            fontSize: 12, fontWeight: 500, color: cfg.color,
                            padding: "4px 10px", borderRadius: 6,
                            background: `${cfg.color}12`,
                            border: `1px solid ${cfg.color}22`,
                          }}>
                            {insight.action}
                          </span>
                        </div>
                      )}
                    </div>
                  </div>
                </motion.div>
              );
            })}
          </div>
        </>
      )}
    </div>
  );
}
