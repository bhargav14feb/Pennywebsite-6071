/**
 * Penny Home — luxury finance dashboard
 * Premium dark UI with minimal green accents
 */
import {
  View,
  Text,
  StyleSheet,
  ScrollView,
  Pressable,
  Dimensions,
  Animated,
  Easing,
} from "react-native";
import { SafeAreaView } from "react-native-safe-area-context";
import { useQuery } from "@tanstack/react-query";
import { useRef, useEffect } from "react";
import { LinearGradient } from "expo-linear-gradient";
import { ArrowRight, Sparkle, ArrowUpRight, ArrowDownRight } from "phosphor-react-native";
import { useRouter } from "expo-router";
import { api } from "../../lib/api";
import { useThemeColors, radius, spacing } from "../../lib/theme";
import { authClient } from "../../lib/auth";
import { useI18n } from "../../lib/i18n";
import { storage } from "../../lib/storage";

const { width: SW } = Dimensions.get("window");

const CATEGORY_ICONS: Record<string, string> = {
  "Food & Dining": "🍜",
  Shopping: "🛍️",
  Transport: "🚗",
  Entertainment: "🎮",
  Subscriptions: "📦",
  Health: "💊",
  Others: "💳",
};

function getGreeting(t: (k: string) => string) {
  const h = new Date().getHours();
  if (h < 12) return t("goodMorning");
  if (h < 17) return t("goodAfternoon");
  return t("goodEvening");
}

function formatDate(dateStr: string, t: (k: string) => string) {
  const d = new Date(dateStr);
  const diff = Math.floor((Date.now() - d.getTime()) / 86400000);
  if (diff === 0) return t("todayLabel");
  if (diff === 1) return t("yesterday");
  return d.toLocaleDateString("en-IN", { month: "short", day: "numeric" });
}

// ─── MICRO SPARKLINE ─────────────────────────────────────────────────────
function SparkBars({ values }: { values: number[] }) {
  const c = useThemeColors();
  const max = Math.max(...values, 1);
  const H = 24;
  return (
    <View style={{ flexDirection: "row", alignItems: "flex-end", height: H, gap: 2 }}>
      {values.map((v, i) => {
        const h = Math.max(3, Math.round((v / max) * H));
        const isLast = i === values.length - 1;
        return (
          <View
            key={i}
            style={{
              width: 5, height: h, borderRadius: 2,
              backgroundColor: isLast ? c.accent : c.surface3,
            }}
          />
        );
      })}
    </View>
  );
}

// ─── GOAL RING (CSS trick via nested views) ───────────────────────────────
function GoalRing({ pct, size = 48 }: { pct: number; size?: number }) {
  const c = useThemeColors();
  return (
    <View style={{ width: size, height: size, alignItems: "center", justifyContent: "center" }}>
      <View style={{
        position: "absolute", width: size, height: size, borderRadius: size / 2,
        borderWidth: 3, borderColor: c.surface3,
      }} />
      <Text style={{ fontSize: 11, fontWeight: "700", color: c.accent }}>{pct}%</Text>
    </View>
  );
}

// ─── SECTION HEADER ───────────────────────────────────────────────────────
function SectionHeader({ title, linkLabel, onLink, c }: {
  title: string; linkLabel?: string; onLink?: () => void;
  c: ReturnType<typeof useThemeColors>;
}) {
  return (
    <View style={sh.row}>
      <Text style={[sh.title, { color: c.text1 }]}>{title}</Text>
      {linkLabel && onLink && (
        <Pressable onPress={onLink} style={sh.link}>
          <Text style={[sh.linkText, { color: c.text3 }]}>{linkLabel}</Text>
          <ArrowRight size={11} color={c.text3} />
        </Pressable>
      )}
    </View>
  );
}
const sh = StyleSheet.create({
  row: { flexDirection: "row", justifyContent: "space-between", alignItems: "center", marginBottom: 14 },
  title: { fontSize: 13, fontWeight: "700", letterSpacing: -0.1 },
  link: { flexDirection: "row", alignItems: "center", gap: 3 },
  linkText: { fontSize: 11, fontWeight: "600" },
});

// ─── HOME SCREEN ──────────────────────────────────────────────────────────
export default function HomeScreen() {
  const c = useThemeColors();
  const router = useRouter();
  const { t } = useI18n();
  const { data: sessionData } = authClient.useSession();
  const session = sessionData?.session;
  const user = sessionData?.user;
  const userInitial = user?.name?.charAt(0)?.toUpperCase() ?? user?.email?.charAt(0)?.toUpperCase() ?? "P";
  const firstName = user?.name?.split(" ")[0] ?? "";

  // First-login gate: send new users through onboarding
  useEffect(() => {
    if (!session) return;
    storage.get("penny_onboarding_done").then((val) => {
      if (val !== "true") {
        router.replace("/onboarding");
      }
    });
  }, [session]);

  const { data: insightData, isLoading } = useQuery({
    queryKey: ["insights"],
    queryFn: async () => {
      const res = await api.insights.$get();
      if (!res.ok) throw new Error(`HTTP ${res.status}`);
      return res.json();
    },
    enabled: !!session,
  });
  const { data: subsData } = useQuery({
    queryKey: ["subscriptions"],
    queryFn: async () => {
      const res = await api.subscriptions.$get();
      if (!res.ok) throw new Error(`HTTP ${res.status}`);
      return res.json();
    },
    enabled: !!session,
  });
  const { data: goalsData } = useQuery({
    queryKey: ["goals"],
    queryFn: async () => {
      const res = await api.goals.$get();
      if (!res.ok) throw new Error(`HTTP ${res.status}`);
      return res.json();
    },
    enabled: !!session,
  });
  const { data: txData } = useQuery({
    queryKey: ["transactions"],
    queryFn: async () => {
      const res = await api.transactions.$get();
      if (!res.ok) throw new Error(`HTTP ${res.status}`);
      return res.json();
    },
    enabled: !!session,
  });

  const summary = (insightData as any)?.summary;
  const subs = (subsData as any)?.subscriptions ?? [];
  const goals = (goalsData as any)?.goals ?? [];
  const txList = (txData as any)?.transactions ?? [];

  const catData: Record<string, number> = summary?.categoryTotals ?? {};
  const totalSpent: number = summary?.totalSpent ?? 0;
  const todaySpend: number = summary?.todaySpend ?? 0;
  const sparkData: number[] = summary?.dailySpending?.map((d: any) => d.amount) ?? [0, 0, 0, 0, 0, 0, 0];

  const subTotal = subs.filter((s: any) => s.isActive).reduce((a: number, s: any) => a + s.amount, 0);
  const recentTx = txList.slice(0, 5);
  const topCat = Object.entries(catData).sort(([, a], [, b]) => (b as number) - (a as number)).slice(0, 4);
  const maxCat = Math.max(...(Object.values(catData) as number[]), 1);

  return (
    <SafeAreaView style={[styles.safe, { backgroundColor: c.bg }]} edges={["top", "left", "right"]}>
      <ScrollView
        style={styles.scroll}
        contentContainerStyle={styles.content}
        showsVerticalScrollIndicator={false}
      >
        {/* ── Topbar ─────────────────────────────────────────────────── */}
        <View style={styles.topbar}>
          <View style={styles.topbarLeft}>
            <Text style={[styles.greeting, { color: c.text3 }]}>
              {getGreeting(t)}{firstName ? `, ${firstName}` : ""}
            </Text>
            <Text style={[styles.dateLabel, { color: c.text1 }]}>
              {new Date().toLocaleDateString("en-IN", { weekday: "long", month: "long", day: "numeric" })}
            </Text>
          </View>
          <View style={[styles.userAvatar, { backgroundColor: c.surface2, borderColor: c.borderSubtle }]}>
            <Text style={[styles.userInitial, { color: c.accent }]}>{userInitial}</Text>
          </View>
        </View>

        {/* ── Hero Spending Card ──────────────────────────────────────── */}
        <LinearGradient
          colors={["#141A15", "#0D1110"]}
          start={{ x: 0, y: 0 }} end={{ x: 1, y: 1 }}
          style={styles.heroCard}
        >
          {/* Subtle glow */}
          <View style={styles.heroGlow} />

          <Text style={styles.heroEyebrow}>SPENT THIS MONTH</Text>
          {isLoading ? (
            <View style={[styles.skeleton, { backgroundColor: c.surface3 }]} />
          ) : (
            <Text style={styles.heroAmount}>
              ₹{totalSpent.toLocaleString("en-IN")}
            </Text>
          )}

          <View style={styles.heroMetrics}>
            <View style={styles.heroMetric}>
              <Text style={styles.metricLabel}>TODAY</Text>
              <Text style={styles.metricVal}>₹{todaySpend.toLocaleString("en-IN")}</Text>
            </View>
            <View style={[styles.metricDiv, { backgroundColor: "rgba(255,255,255,0.06)" }]} />
            <View style={styles.heroMetric}>
              <Text style={styles.metricLabel}>VS LAST MO</Text>
              <View style={{ flexDirection: "row", alignItems: "center", gap: 2 }}>
                <ArrowUpRight size={11} color="#E07070" />
                <Text style={[styles.metricVal, { color: "#E07070" }]}>+12%</Text>
              </View>
            </View>
            <View style={[styles.metricDiv, { backgroundColor: "rgba(255,255,255,0.06)" }]} />
            <View style={styles.heroMetric}>
              <Text style={styles.metricLabel}>SUBS</Text>
              <Text style={styles.metricVal}>₹{subTotal.toLocaleString("en-IN")}</Text>
            </View>
          </View>

          <View style={styles.heroSpark}>
            <Text style={styles.sparkLabel}>7-day trend</Text>
            <SparkBars values={sparkData} />
          </View>
        </LinearGradient>

        {/* ── Today's Quick Stats ──────────────────────────────────────── */}
        <View style={styles.statsRow}>
          {[
            { label: "Top spend", value: topCat[0] ? topCat[0][0].split(" ")[0] : "—", icon: CATEGORY_ICONS[topCat[0]?.[0] ?? ""] ?? "💳" },
            { label: "Savings streak", value: "3 days 🔥", icon: null },
            { label: "Goals", value: `${goals.length} active`, icon: null },
          ].map((stat, i) => (
            <View key={i} style={[styles.statCard, { backgroundColor: c.surface, borderColor: c.borderSubtle }]}>
              <Text style={[styles.statLabel, { color: c.text3 }]}>{stat.label}</Text>
              <Text style={[styles.statValue, { color: c.text1 }]}>
                {stat.icon ? `${stat.icon} ` : ""}{stat.value}
              </Text>
            </View>
          ))}
        </View>

        {/* ── Spending by Category ─────────────────────────────────────── */}
        {topCat.length > 0 && (
          <View style={[styles.card, { backgroundColor: c.surface, borderColor: c.borderSubtle }]}>
            <SectionHeader
              title="Spending"
              linkLabel="All"
              onLink={() => router.push("/(tabs)/transactions")}
              c={c}
            />
            {topCat.map(([cat, amt]) => {
              const barW = Math.round(((amt as number) / maxCat) * 100);
              return (
                <View key={cat} style={styles.catRow}>
                  <View style={[styles.catIcon, { backgroundColor: c.surface2 }]}>
                    <Text style={{ fontSize: 15 }}>{CATEGORY_ICONS[cat] || "💳"}</Text>
                  </View>
                  <View style={{ flex: 1, gap: 5 }}>
                    <View style={styles.catLabelRow}>
                      <Text style={[styles.catName, { color: c.text2 }]}>{cat}</Text>
                      <Text style={[styles.catAmt, { color: c.text1 }]}>
                        ₹{(amt as number).toLocaleString("en-IN")}
                      </Text>
                    </View>
                    <View style={[styles.barTrack, { backgroundColor: c.surface3 }]}>
                      <View style={[styles.barFill, { width: `${barW}%`, backgroundColor: c.accent }]} />
                    </View>
                  </View>
                </View>
              );
            })}
          </View>
        )}

        {/* ── Goals Progress ──────────────────────────────────────────── */}
        {goals.length > 0 && (
          <View style={[styles.card, { backgroundColor: c.surface, borderColor: c.borderSubtle }]}>
            <SectionHeader
              title="Goals"
              linkLabel="Manage"
              onLink={() => router.push("/(tabs)/goals")}
              c={c}
            />
            {goals.slice(0, 2).map((g: any, i: number) => {
              const cur = g.currentAmount ?? g.current ?? 0;
              const tar = g.targetAmount ?? g.target ?? 1;
              const pct = Math.min(100, Math.round((cur / tar) * 100));
              return (
                <View key={i} style={[styles.goalRow, { borderTopColor: i > 0 ? c.borderLight : "transparent" }]}>
                  <View style={[styles.catIcon, { backgroundColor: c.surface2 }]}>
                    <Text style={{ fontSize: 15 }}>{g.emoji || "🎯"}</Text>
                  </View>
                  <View style={{ flex: 1, gap: 6 }}>
                    <View style={styles.catLabelRow}>
                      <Text style={[styles.catName, { color: c.text2 }]}>{g.name}</Text>
                      <View style={[styles.pctBadge, { backgroundColor: c.accentDim }]}>
                        <Text style={[styles.pctText, { color: c.accent }]}>{pct}%</Text>
                      </View>
                    </View>
                    <View style={[styles.barTrack, { backgroundColor: c.surface3 }]}>
                      <View style={[styles.barFill, { width: `${pct}%`, backgroundColor: c.accent }]} />
                    </View>
                    <Text style={[styles.goalAmt, { color: c.text3 }]}>
                      ₹{cur.toLocaleString("en-IN")} of ₹{tar.toLocaleString("en-IN")}
                    </Text>
                  </View>
                </View>
              );
            })}
          </View>
        )}

        {/* ── Recent Transactions ──────────────────────────────────────── */}
        <View style={[styles.card, { backgroundColor: c.surface, borderColor: c.borderSubtle }]}>
          <SectionHeader
            title="Recent"
            linkLabel="All"
            onLink={() => router.push("/(tabs)/transactions")}
            c={c}
          />
          {recentTx.length === 0 ? (
            <Text style={[styles.emptyText, { color: c.text3 }]}>No transactions yet. Tell Penny about a spend.</Text>
          ) : (
            recentTx.map((tx: any, i: number) => (
              <View key={tx.id || i} style={[styles.txRow, { borderTopColor: i > 0 ? c.borderLight : "transparent" }]}>
                <View style={[styles.catIcon, { backgroundColor: c.surface2 }]}>
                  <Text style={{ fontSize: 15 }}>{CATEGORY_ICONS[tx.category] || "💳"}</Text>
                </View>
                <View style={{ flex: 1, minWidth: 0 }}>
                  <Text style={[styles.txDesc, { color: c.text1 }]} numberOfLines={1}>{tx.description}</Text>
                  <Text style={[styles.txMeta, { color: c.text3 }]} numberOfLines={1}>
                    {formatDate(tx.date, t)} · {tx.category}
                  </Text>
                </View>
                <Text style={[styles.txAmt, { color: c.text2 }]}>
                  −₹{Number(tx.amount).toLocaleString("en-IN")}
                </Text>
              </View>
            ))
          )}
        </View>

        {/* ── Subscriptions ───────────────────────────────────────────── */}
        <View style={[styles.card, { backgroundColor: c.surface, borderColor: c.borderSubtle }]}>
          <SectionHeader
            title="Subscriptions"
            linkLabel="Manage"
            onLink={() => router.push("/(tabs)/subscriptions")}
            c={c}
          />
          {subs.length === 0 ? (
            <Text style={[styles.emptyText, { color: c.text3 }]}>No active subscriptions tracked.</Text>
          ) : (
            <>
              <View style={{ flexDirection: "row", flexWrap: "wrap", gap: 6, marginBottom: 12 }}>
                {subs.slice(0, 4).map((sub: any, i: number) => (
                  <View key={i} style={[styles.subPill, { backgroundColor: c.surface2, borderColor: c.borderSubtle }]}>
                    <Text style={{ fontSize: 12 }}>{sub.icon}</Text>
                    <Text style={[styles.subPillText, { color: c.text2 }]} numberOfLines={1}>{sub.name}</Text>
                  </View>
                ))}
              </View>
              <View style={[styles.subFooter, { borderTopColor: c.borderLight }]}>
                <Text style={[styles.subFooterLabel, { color: c.text3 }]}>Monthly total</Text>
                <Text style={[styles.subFooterAmt, { color: c.text1 }]}>₹{subTotal.toLocaleString("en-IN")}/mo</Text>
              </View>
            </>
          )}
        </View>

        {/* ── Ask Penny CTA ────────────────────────────────────────────── */}
        <Pressable
          style={[styles.ctaCard, { backgroundColor: c.surface, borderColor: c.borderSubtle }]}
          onPress={() => router.push("/(tabs)/chat")}
        >
          <View style={[styles.ctaIcon, { backgroundColor: c.accentDim }]}>
            <Sparkle size={18} weight="fill" color={c.accent} />
          </View>
          <View style={{ flex: 1 }}>
            <Text style={[styles.ctaTitle, { color: c.text1 }]}>Ask Penny</Text>
            <Text style={[styles.ctaSub, { color: c.text3 }]}>Log expenses, set goals, get insights</Text>
          </View>
          <ArrowRight size={16} color={c.text3} />
        </Pressable>
      </ScrollView>
    </SafeAreaView>
  );
}

const styles = StyleSheet.create({
  safe: { flex: 1 },
  scroll: { flex: 1 },
  content: { paddingHorizontal: 16, paddingTop: 16, paddingBottom: 40, gap: 12 },

  // Topbar
  topbar: { flexDirection: "row", justifyContent: "space-between", alignItems: "center", marginBottom: 4 },
  topbarLeft: { flex: 1, minWidth: 0, marginRight: 12 },
  greeting: { fontSize: 12, fontWeight: "500", marginBottom: 2 },
  dateLabel: { fontSize: 20, fontWeight: "700", letterSpacing: -0.5 },
  userAvatar: {
    width: 38, height: 38, borderRadius: 19,
    borderWidth: 1, alignItems: "center", justifyContent: "center", flexShrink: 0,
  },
  userInitial: { fontSize: 15, fontWeight: "700" },

  // Hero card
  heroCard: {
    borderRadius: 20, padding: 20, overflow: "hidden",
    borderWidth: 1, borderColor: "rgba(111,207,160,0.10)",
  },
  heroGlow: {
    position: "absolute", top: -60, right: -40, width: 160, height: 160,
    borderRadius: 80, backgroundColor: "rgba(111,207,160,0.04)",
  },
  heroEyebrow: {
    fontSize: 9, color: "rgba(255,255,255,0.30)", fontWeight: "700",
    letterSpacing: 1.5, marginBottom: 6,
  },
  heroAmount: {
    fontSize: 36, fontWeight: "300", color: "#EDEFEB",
    letterSpacing: -1.2, marginBottom: 18,
  },
  skeleton: { height: 36, width: 150, borderRadius: 8, marginBottom: 18 },
  heroMetrics: { flexDirection: "row", alignItems: "center", marginBottom: 16 },
  heroMetric: { flex: 1, alignItems: "center" },
  metricLabel: { fontSize: 8, color: "rgba(255,255,255,0.28)", fontWeight: "700", letterSpacing: 1, marginBottom: 4 },
  metricVal: { fontSize: 13, fontWeight: "600", color: "#EDEFEB" },
  metricDiv: { width: 1, height: 28 },
  heroSpark: {
    flexDirection: "row", alignItems: "center", justifyContent: "space-between",
    paddingTop: 14, borderTopWidth: 1, borderTopColor: "rgba(255,255,255,0.06)",
  },
  sparkLabel: { fontSize: 10, color: "rgba(255,255,255,0.28)" },

  // Quick stats row
  statsRow: { flexDirection: "row", gap: 8 },
  statCard: {
    flex: 1, borderRadius: 14, borderWidth: 1,
    paddingVertical: 11, paddingHorizontal: 10,
  },
  statLabel: { fontSize: 9, fontWeight: "700", letterSpacing: 0.5, marginBottom: 4 },
  statValue: { fontSize: 12, fontWeight: "600" },

  // Generic card
  card: {
    borderRadius: 18, padding: 16, borderWidth: 1,
  },

  // Category rows
  catRow: { flexDirection: "row", alignItems: "center", gap: 10, marginBottom: 10 },
  catLabelRow: { flexDirection: "row", justifyContent: "space-between", alignItems: "center" },
  catIcon: { width: 36, height: 36, borderRadius: 10, alignItems: "center", justifyContent: "center", flexShrink: 0 },
  catName: { fontSize: 12, fontWeight: "500", flex: 1 },
  catAmt: { fontSize: 12, fontWeight: "700", flexShrink: 0 },
  barTrack: { height: 4, borderRadius: 2, overflow: "hidden" },
  barFill: { height: "100%", borderRadius: 2 },

  // Goals
  goalRow: { flexDirection: "row", alignItems: "flex-start", gap: 10, paddingTop: 10, borderTopWidth: 1 },
  goalAmt: { fontSize: 10, fontWeight: "500" },
  pctBadge: { paddingHorizontal: 7, paddingVertical: 2, borderRadius: 99 },
  pctText: { fontSize: 10, fontWeight: "700" },

  // Transactions
  txRow: { flexDirection: "row", alignItems: "center", gap: 10, paddingTop: 10, borderTopWidth: 1 },
  txDesc: { fontSize: 13, fontWeight: "500" },
  txMeta: { fontSize: 10, marginTop: 2 },
  txAmt: { fontSize: 13, fontWeight: "600", flexShrink: 0 },

  emptyText: { fontSize: 12, textAlign: "center", paddingVertical: 8 },

  // Subscriptions
  subPill: {
    flexDirection: "row", alignItems: "center", gap: 5,
    paddingHorizontal: 10, paddingVertical: 6, borderRadius: 99, borderWidth: 1,
  },
  subPillText: { fontSize: 11, fontWeight: "500" },
  subFooter: { flexDirection: "row", justifyContent: "space-between", alignItems: "center", paddingTop: 10, borderTopWidth: 1 },
  subFooterLabel: { fontSize: 11 },
  subFooterAmt: { fontSize: 13, fontWeight: "700" },

  // CTA
  ctaCard: {
    flexDirection: "row", alignItems: "center", gap: 12,
    borderRadius: 16, padding: 14, borderWidth: 1,
  },
  ctaIcon: { width: 40, height: 40, borderRadius: 12, alignItems: "center", justifyContent: "center" },
  ctaTitle: { fontSize: 14, fontWeight: "700" },
  ctaSub: { fontSize: 11, marginTop: 2 },
});
