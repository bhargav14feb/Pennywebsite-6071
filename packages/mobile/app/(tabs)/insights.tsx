import React from "react";
import {
  View,
  Text,
  ScrollView,
  Pressable,
  StyleSheet,
  ActivityIndicator,
  Dimensions,
} from "react-native";
import { SafeAreaView } from "react-native-safe-area-context";
import { useQuery } from "@tanstack/react-query";
import {
  ChartLine,
  TrendUp,
  TrendDown,
  Warning,
  CheckCircle,
  Info,
  Sparkle,
  ArrowRight,
  CalendarBlank,
} from "phosphor-react-native";
import { useThemeColors, spacing, radius } from "../../lib/theme";
import { baseUrl } from "../../lib/api";
import { storage } from "../../lib/storage";
import { useI18n } from "../../lib/i18n";

const SESSION_KEY = "penny_session_token";
const { width: SW } = Dimensions.get("window");

type Insight = {
  id: string;
  type: "warning" | "success" | "info" | "tip";
  title: string;
  message: string;
  cta: string | null;
  ctaAction: string | null;
};

type DailySpend = {
  day: string;
  date: string;
  amount: number;
};

type Summary = {
  totalSpent: number;
  lastMonthTotal: number;
  percentChange: number;
  categoryTotals: Record<string, number>;
  dailySpending: DailySpend[];
  todaySpend: number;
  todayTxCount: number;
};

const CATEGORY_ICONS: Record<string, string> = {
  "Food & Dining": "🍜",
  Shopping: "🛍️",
  Transport: "🚗",
  Entertainment: "🎮",
  Subscriptions: "📦",
  Health: "💊",
  Others: "💳",
};

function fmt(n: number) {
  return "₹" + Math.round(n).toLocaleString("en-IN");
}

function SpendBar({ values, c }: { values: DailySpend[]; c: ReturnType<typeof useThemeColors> }) {
  const max = Math.max(...values.map(v => v.amount), 1);
  const barW = (SW - 80) / values.length - 6;
  const H = 56;

  return (
    <View style={{ flexDirection: "row", alignItems: "flex-end", gap: 6, height: H + 20 }}>
      {values.map((v, i) => {
        const h = v.amount > 0 ? Math.max(6, Math.round((v.amount / max) * H)) : 4;
        const isToday = i === values.length - 1;
        return (
          <View key={v.date} style={{ alignItems: "center", gap: 4 }}>
            <View
              style={{
                width: barW,
                height: h,
                borderRadius: 4,
                backgroundColor: isToday ? c.accent : c.surface3,
              }}
            />
            <Text style={{ fontSize: 10, color: isToday ? c.accent : c.text3, fontWeight: isToday ? "700" : "400" }}>
              {v.day}
            </Text>
          </View>
        );
      })}
    </View>
  );
}

function InsightCard({ insight, c }: { insight: Insight; c: ReturnType<typeof useThemeColors> }) {
  const configs = {
    warning: { bg: "rgba(240,112,112,0.08)", border: "rgba(240,112,112,0.20)", icon: Warning, col: "#F07070" },
    success: { bg: "rgba(125,212,160,0.08)", border: "rgba(125,212,160,0.20)", icon: CheckCircle, col: "#7DD4A0" },
    info: { bg: "rgba(123,168,224,0.08)", border: "rgba(123,168,224,0.20)", icon: Info, col: "#7BA8E0" },
    tip: { bg: "rgba(232,197,110,0.08)", border: "rgba(232,197,110,0.20)", icon: Sparkle, col: "#E8C56E" },
  };
  const cfg = configs[insight.type] ?? configs.tip;
  const Icon = cfg.icon;

  return (
    <View style={[styles.insightCard, { backgroundColor: cfg.bg, borderColor: cfg.border }]}>
      <View style={[styles.insightIconWrap, { backgroundColor: cfg.col + "22" }]}>
        <Icon size={18} color={cfg.col} weight="fill" />
      </View>
      <View style={{ flex: 1, gap: 4 }}>
        <Text style={[styles.insightTitle, { color: c.text1 }]}>{insight.title}</Text>
        <Text style={[styles.insightMsg, { color: c.text2 }]}>{insight.message}</Text>
        {insight.cta && (
          <Pressable style={styles.insightCTA}>
            <Text style={[styles.insightCTAText, { color: cfg.col }]}>{insight.cta}</Text>
            <ArrowRight size={12} color={cfg.col} weight="bold" />
          </Pressable>
        )}
      </View>
    </View>
  );
}

function CategoryRow({
  cat,
  amount,
  total,
  c,
}: {
  cat: string;
  amount: number;
  total: number;
  c: ReturnType<typeof useThemeColors>;
}) {
  const pct = total > 0 ? (amount / total) * 100 : 0;
  const icon = CATEGORY_ICONS[cat] ?? "💳";

  return (
    <View style={styles.catRow}>
      <Text style={styles.catIcon}>{icon}</Text>
      <View style={{ flex: 1, gap: 4 }}>
        <View style={styles.catLabelRow}>
          <Text style={[styles.catName, { color: c.text1 }]}>{cat}</Text>
          <Text style={[styles.catAmount, { color: c.text1 }]}>{fmt(amount)}</Text>
        </View>
        <View style={[styles.catBar, { backgroundColor: c.surface3 }]}>
          <View
            style={[
              styles.catBarFill,
              {
                width: `${Math.min(100, pct)}%` as any,
                backgroundColor: pct > 40 ? "#F07070" : pct > 25 ? "#E8C56E" : c.accent,
              },
            ]}
          />
        </View>
        <Text style={[styles.catPct, { color: c.text3 }]}>{Math.round(pct)}% of total</Text>
      </View>
    </View>
  );
}

export default function InsightsScreen() {
  const c = useThemeColors();
  const { t } = useI18n();

  const { data, isLoading } = useQuery({
    queryKey: ["insights"],
    queryFn: async () => {
      const token = await storage.get(SESSION_KEY);
      const res = await fetch(`${baseUrl}/api/insights`, {
        headers: { Authorization: `Bearer ${token}` },
      });
      if (!res.ok) throw new Error("Failed");
      return res.json() as Promise<{ insights: Insight[]; summary: Summary }>;
    },
  });

  const insights = data?.insights ?? [];
  const summary = data?.summary;

  const categoryEntries = summary
    ? Object.entries(summary.categoryTotals)
        .filter(([, v]) => v > 0)
        .sort(([, a], [, b]) => b - a)
    : [];

  const now = new Date();
  const monthLabel = now.toLocaleDateString("en-IN", { month: "long", year: "numeric" });

  if (isLoading) {
    return (
      <SafeAreaView style={[styles.root, { backgroundColor: c.bg }]} edges={["top"]}>
        <View style={styles.loadingWrap}>
          <ActivityIndicator color={c.accent} />
          <Text style={[styles.loadingText, { color: c.text3 }]}>{t("analysing")}</Text>
        </View>
      </SafeAreaView>
    );
  }

  return (
    <SafeAreaView style={[styles.root, { backgroundColor: c.bg }]} edges={["top"]}>
      <ScrollView contentContainerStyle={styles.scroll} showsVerticalScrollIndicator={false}>
        {/* Header */}
        <View style={styles.pageHeader}>
          <View>
            <Text style={[styles.pageTitle, { color: c.text1 }]}>{t("insightsTitle")}</Text>
            <View style={styles.dateRow}>
              <CalendarBlank size={12} color={c.text3} />
              <Text style={[styles.dateText, { color: c.text3 }]}>{monthLabel}</Text>
            </View>
          </View>
          <View style={[styles.headerIcon, { backgroundColor: c.accentDim }]}>
            <ChartLine size={20} color={c.accent} weight="fill" />
          </View>
        </View>

        {/* Summary cards */}
        <View style={styles.summaryRow}>
          <View style={[styles.summaryCard, { backgroundColor: c.surface, borderColor: c.border }]}>
            <Text style={[styles.summaryLabel, { color: c.text3 }]}>{t("thisMonthLabel")}</Text>
            <Text style={[styles.summaryValue, { color: c.text1 }]}>{fmt(summary?.totalSpent ?? 0)}</Text>
            {summary && summary.percentChange !== 0 && (
              <View style={styles.changeRow}>
                {summary.percentChange > 0 ? (
                  <TrendUp size={12} color="#F07070" />
                ) : (
                  <TrendDown size={12} color="#7DD4A0" />
                )}
                <Text
                  style={[
                    styles.changeText,
                    { color: summary.percentChange > 0 ? "#F07070" : "#7DD4A0" },
                  ]}
                >
                  {Math.abs(summary.percentChange)}% vs last month
                </Text>
              </View>
            )}
          </View>
          <View style={[styles.summaryCard, { backgroundColor: c.surface, borderColor: c.border }]}>
            <Text style={[styles.summaryLabel, { color: c.text3 }]}>{t("todayLabel")}</Text>
            <Text style={[styles.summaryValue, { color: c.text1 }]}>{fmt(summary?.todaySpend ?? 0)}</Text>
            <Text style={[styles.summaryMeta, { color: c.text3 }]}>
              {summary?.todayTxCount ?? 0} transaction{summary?.todayTxCount !== 1 ? "s" : ""}
            </Text>
          </View>
        </View>

        {/* 7-day chart */}
        {summary && summary.dailySpending.length > 0 && (
          <View style={[styles.section, { backgroundColor: c.surface, borderColor: c.border }]}>
            <Text style={[styles.sectionTitle, { color: c.text1 }]}>{t("last7days")}</Text>
            <SpendBar values={summary.dailySpending} c={c} />
          </View>
        )}

        {/* AI Insights */}
        {insights.length > 0 && (
          <View style={styles.insightsSection}>
            <View style={styles.sectionHeaderRow}>
              <Sparkle size={14} color={c.accent} weight="fill" />
              <Text style={[styles.sectionHeaderText, { color: c.text2 }]}>{t("aiInsights")}</Text>
            </View>
            {insights.map(i => (
              <InsightCard key={i.id} insight={i} c={c} />
            ))}
          </View>
        )}

        {/* Category breakdown */}
        {categoryEntries.length > 0 && (
          <View style={[styles.section, { backgroundColor: c.surface, borderColor: c.border }]}>
            <Text style={[styles.sectionTitle, { color: c.text1 }]}>{t("spendingByCategory")}</Text>
            <View style={{ gap: 16 }}>
              {categoryEntries.map(([cat, amt]) => (
                <CategoryRow
                  key={cat}
                  cat={cat}
                  amount={amt}
                  total={summary?.totalSpent ?? 1}
                  c={c}
                />
              ))}
            </View>
          </View>
        )}

        {/* Empty state */}
        {!isLoading && insights.length === 0 && categoryEntries.length === 0 && (
          <View style={styles.emptyWrap}>
            <Text style={styles.emptyEmoji}>📊</Text>
            <Text style={[styles.emptyTitle, { color: c.text1 }]}>{t("noInsightsYet")}</Text>
            <Text style={[styles.emptyMsg, { color: c.text3 }]}>{t("noInsightsMsg")}</Text>
          </View>
        )}

        <View style={{ height: 32 }} />
      </ScrollView>
    </SafeAreaView>
  );
}

const styles = StyleSheet.create({
  root: { flex: 1 },
  scroll: { paddingHorizontal: 20, paddingTop: 4, paddingBottom: 24 },
  loadingWrap: { flex: 1, alignItems: "center", justifyContent: "center", gap: 12 },
  loadingText: { fontSize: 14 },

  pageHeader: {
    flexDirection: "row",
    justifyContent: "space-between",
    alignItems: "center",
    marginBottom: 20,
    paddingTop: 8,
  },
  pageTitle: { fontSize: 26, fontWeight: "800", letterSpacing: -0.5 },
  dateRow: { flexDirection: "row", alignItems: "center", gap: 4, marginTop: 3 },
  dateText: { fontSize: 12 },
  headerIcon: { width: 42, height: 42, borderRadius: 14, alignItems: "center", justifyContent: "center" },

  summaryRow: { flexDirection: "row", gap: 12, marginBottom: 14 },
  summaryCard: {
    flex: 1,
    borderRadius: 16,
    borderWidth: 1,
    padding: 16,
    gap: 4,
  },
  summaryLabel: { fontSize: 12, fontWeight: "500" },
  summaryValue: { fontSize: 22, fontWeight: "800", letterSpacing: -0.5 },
  summaryMeta: { fontSize: 11 },
  changeRow: { flexDirection: "row", alignItems: "center", gap: 4, marginTop: 2 },
  changeText: { fontSize: 11, fontWeight: "600" },

  section: {
    borderRadius: 16,
    borderWidth: 1,
    padding: 18,
    marginBottom: 14,
    gap: 14,
  },
  sectionTitle: { fontSize: 15, fontWeight: "700" },

  insightsSection: { gap: 10, marginBottom: 14 },
  sectionHeaderRow: { flexDirection: "row", alignItems: "center", gap: 6, marginBottom: 2 },
  sectionHeaderText: { fontSize: 13, fontWeight: "600" },

  insightCard: {
    flexDirection: "row",
    gap: 12,
    borderRadius: 14,
    borderWidth: 1,
    padding: 14,
    alignItems: "flex-start",
  },
  insightIconWrap: {
    width: 36,
    height: 36,
    borderRadius: 10,
    alignItems: "center",
    justifyContent: "center",
    flexShrink: 0,
  },
  insightTitle: { fontSize: 14, fontWeight: "700" },
  insightMsg: { fontSize: 13, lineHeight: 19 },
  insightCTA: { flexDirection: "row", alignItems: "center", gap: 4, marginTop: 4 },
  insightCTAText: { fontSize: 12, fontWeight: "600" },

  catRow: { flexDirection: "row", gap: 12, alignItems: "center" },
  catIcon: { fontSize: 22, width: 32, textAlign: "center" },
  catLabelRow: { flexDirection: "row", justifyContent: "space-between", alignItems: "center" },
  catName: { fontSize: 13, fontWeight: "600" },
  catAmount: { fontSize: 13, fontWeight: "700" },
  catBar: { height: 5, borderRadius: 3, overflow: "hidden" },
  catBarFill: { height: "100%", borderRadius: 3 },
  catPct: { fontSize: 11 },

  emptyWrap: { alignItems: "center", paddingVertical: 48, gap: 10 },
  emptyEmoji: { fontSize: 40 },
  emptyTitle: { fontSize: 18, fontWeight: "700" },
  emptyMsg: { fontSize: 14, textAlign: "center", lineHeight: 20, maxWidth: 280 },
});
