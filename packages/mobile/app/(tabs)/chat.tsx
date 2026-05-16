/**
 * Penny Chat — luxury AI companion screen
 * Premium finance assistant with memory panel, structured responses,
 * voice button, typing animation, and glassmorphism accents.
 */
import React, { useRef, useEffect, useCallback, useState } from "react";
import {
  View,
  Text,
  TextInput,
  StyleSheet,
  ScrollView,
  Pressable,
  KeyboardAvoidingView,
  Platform,
  ActivityIndicator,
  Animated,
  Easing,
  Modal,
  TouchableOpacity,
} from "react-native";
import { SafeAreaView } from "react-native-safe-area-context";
import { useChat } from "@ai-sdk/react";
import { ReadableStream as PolyReadableStream } from "web-streams-polyfill";
import { useQuery, useQueryClient } from "@tanstack/react-query";
import { useThemeColors, radius, spacing } from "../../lib/theme";
import { useI18n } from "../../lib/i18n";
import { baseUrl, api } from "../../lib/api";
import { storage } from "../../lib/storage";
import {
  PaperPlaneTilt,
  Sparkle,
  ArrowsClockwise,
  Microphone,
  Brain,
  X,
  Check,
  Warning,
} from "phosphor-react-native";

const SESSION_KEY = "penny_session_token";

// ─── MEMORY PANEL DATA ────────────────────────────────────────────────────
// (real data fetched from API — see MemoryPanel)

// ─── SUGGESTION PILLS ────────────────────────────────────────────────────
function SuggestionPill({
  label,
  onPress,
  c,
}: {
  label: string;
  onPress: () => void;
  c: ReturnType<typeof useThemeColors>;
}) {
  return (
    <Pressable
      style={[suggStyle.pill, { backgroundColor: c.surface2, borderColor: c.borderSubtle }]}
      onPress={onPress}
      android_ripple={{ color: c.accentDim }}
    >
      <Text style={[suggStyle.text, { color: c.text2 }]}>{label}</Text>
    </Pressable>
  );
}
const suggStyle = StyleSheet.create({
  pill: {
    paddingHorizontal: 14,
    paddingVertical: 8,
    borderRadius: 20,
    borderWidth: 1,
  },
  text: { fontSize: 13, fontWeight: "500" },
});

// ─── TYPING ANIMATION ────────────────────────────────────────────────────
function TypingIndicator({ c }: { c: ReturnType<typeof useThemeColors> }) {
  const dots = [useRef(new Animated.Value(0)).current, useRef(new Animated.Value(0)).current, useRef(new Animated.Value(0)).current];

  useEffect(() => {
    const anims = dots.map((dot, i) =>
      Animated.loop(
        Animated.sequence([
          Animated.delay(i * 150),
          Animated.timing(dot, { toValue: 1, duration: 400, useNativeDriver: true, easing: Easing.ease }),
          Animated.timing(dot, { toValue: 0, duration: 400, useNativeDriver: true, easing: Easing.ease }),
          Animated.delay(600),
        ])
      )
    );
    anims.forEach((a) => a.start());
    return () => anims.forEach((a) => a.stop());
  }, []);

  return (
    <View style={typingStyle.row}>
      <View style={[typingStyle.avatar, { backgroundColor: c.surface2, borderColor: c.border }]}>
        <Sparkle size={12} weight="fill" color={c.accent} />
      </View>
      <View style={[typingStyle.bubble, { backgroundColor: c.surface2, borderColor: c.borderSubtle }]}>
        <Text style={[typingStyle.label, { color: c.text3 }]}>Penny is thinking</Text>
        <View style={typingStyle.dotsRow}>
          {dots.map((dot, i) => (
            <Animated.View
              key={i}
              style={[typingStyle.dot, { backgroundColor: c.accent, opacity: dot }]}
            />
          ))}
        </View>
      </View>
    </View>
  );
}

const typingStyle = StyleSheet.create({
  row: { flexDirection: "row", alignItems: "flex-end", gap: 8, marginVertical: 4 },
  avatar: {
    width: 26, height: 26, borderRadius: 13,
    alignItems: "center", justifyContent: "center", borderWidth: 1,
  },
  bubble: {
    flexDirection: "row", alignItems: "center", gap: 8,
    paddingHorizontal: 14, paddingVertical: 10,
    borderRadius: 18, borderBottomLeftRadius: 4, borderWidth: 1,
  },
  label: { fontSize: 12, fontWeight: "500" },
  dotsRow: { flexDirection: "row", gap: 4, alignItems: "center" },
  dot: { width: 5, height: 5, borderRadius: 3 },
});

// ─── STRUCTURED AI BUBBLE ─────────────────────────────────────────────────
function safeStr(val: any): string {
  if (typeof val === "string") return val;
  if (val == null) return "";
  return JSON.stringify(val);
}

function parseStructuredContent(content: any) {
  const lines = safeStr(content).trim().split("\n");
  const pairs: { key: string; value: string }[] = [];
  const textLines: string[] = [];

  for (const line of lines) {
    const match = line.match(/^([A-Z][a-zA-Z\s]+):\s*(.+)$/);
    if (match) {
      pairs.push({ key: match[1], value: match[2] });
    } else {
      textLines.push(line);
    }
  }

  return { pairs, textLines };
}

function AIBubble({
  content,
  c,
}: {
  content: any;
  c: ReturnType<typeof useThemeColors>;
}) {
  const { pairs, textLines } = parseStructuredContent(content);
  const plainText = textLines.filter((l) => l.trim()).join("\n");

  return (
    <View style={aiBubble.row}>
      <View style={[aiBubble.avatar, { backgroundColor: c.surface2, borderColor: c.border }]}>
        <Sparkle size={12} weight="fill" color={c.accent} />
      </View>
      <View style={[aiBubble.bubble, { backgroundColor: c.surface2, borderColor: c.borderSubtle }]}>
        {plainText ? (
          <Text style={[aiBubble.text, { color: c.text1 }]}>{plainText}</Text>
        ) : null}
        {pairs.length > 0 && (
          <View style={[aiBubble.kvBlock, plainText ? { marginTop: 10 } : null, { borderTopColor: c.borderLight }]}>
            {pairs.map((p, i) => (
              <View key={i} style={aiBubble.kvRow}>
                <Text style={[aiBubble.kvKey, { color: c.text3 }]}>{p.key}</Text>
                <Text style={[aiBubble.kvVal, { color: c.text1 }]}>{p.value}</Text>
              </View>
            ))}
          </View>
        )}
      </View>
    </View>
  );
}

const aiBubble = StyleSheet.create({
  row: { flexDirection: "row", alignItems: "flex-start", gap: 8, marginVertical: 4 },
  avatar: {
    width: 26, height: 26, borderRadius: 13,
    alignItems: "center", justifyContent: "center",
    borderWidth: 1, marginTop: 4, flexShrink: 0,
  },
  bubble: {
    maxWidth: "82%",
    paddingHorizontal: 14, paddingVertical: 11,
    borderRadius: 18, borderBottomLeftRadius: 4, borderWidth: 1,
  },
  text: { fontSize: 15, lineHeight: 23, fontWeight: "400" },
  kvBlock: { borderTopWidth: 1, paddingTop: 8, gap: 5 },
  kvRow: { flexDirection: "row", justifyContent: "space-between", alignItems: "center", gap: 12 },
  kvKey: { fontSize: 11, fontWeight: "600", letterSpacing: 0.3 },
  kvVal: { fontSize: 13, fontWeight: "600", textAlign: "right", flex: 1 },
});

// ─── USER BUBBLE ─────────────────────────────────────────────────────────
function UserBubble({ content, c }: { content: any; c: ReturnType<typeof useThemeColors> }) {
  return (
    <View style={userBubble.row}>
      <View style={[userBubble.bubble, { backgroundColor: c.surface3, borderColor: c.borderSubtle }]}>
        <Text style={[userBubble.text, { color: c.text1 }]}>{safeStr(content)}</Text>
      </View>
    </View>
  );
}
const userBubble = StyleSheet.create({
  row: { flexDirection: "row", justifyContent: "flex-end", marginVertical: 4 },
  bubble: {
    maxWidth: "78%",
    paddingHorizontal: 14, paddingVertical: 11,
    borderRadius: 18, borderBottomRightRadius: 4, borderWidth: 1,
  },
  text: { fontSize: 15, lineHeight: 23, fontWeight: "400" },
});

// ─── TOOL RESULT CHIP ────────────────────────────────────────────────────
function ToolResultChip({
  result,
  c,
}: {
  result: any;
  c: ReturnType<typeof useThemeColors>;
}) {
  const isError = result?.success === false;
  const data = result?.data;
  const msg = result?.message ?? (isError ? "Could not complete action" : "Action completed");

  return (
    <View style={[chipStyle.wrap, { marginLeft: 34 }]}>
      <View style={[
        chipStyle.chip,
        {
          backgroundColor: isError ? "rgba(224,112,112,0.10)" : "rgba(111,207,160,0.08)",
          borderColor: isError ? "rgba(224,112,112,0.25)" : "rgba(111,207,160,0.20)",
        }
      ]}>
        <View style={chipStyle.iconRow}>
          {isError ? (
            <Warning size={13} weight="fill" color={c.negative} />
          ) : (
            <Check size={13} weight="bold" color={c.accent} />
          )}
          <Text style={[chipStyle.label, { color: isError ? c.negative : c.accent }]}>
            {msg}
          </Text>
        </View>
        {data && typeof data === "object" && (
          <View style={[chipStyle.dataBlock, { borderTopColor: isError ? "rgba(224,112,112,0.15)" : "rgba(111,207,160,0.12)" }]}>
            {Object.entries(data)
              .filter(([k]) => !["id", "userId", "createdAt", "updatedAt"].includes(k))
              .slice(0, 4)
              .map(([k, v], i) => (
                <View key={i} style={chipStyle.dataRow}>
                  <Text style={[chipStyle.dataKey, { color: c.text3 }]}>
                    {k.replace(/([A-Z])/g, " $1").trim()}
                  </Text>
                  <Text style={[chipStyle.dataVal, { color: c.text2 }]}>{String(v)}</Text>
                </View>
              ))}
          </View>
        )}
      </View>
    </View>
  );
}
const chipStyle = StyleSheet.create({
  wrap: { marginVertical: 3 },
  chip: {
    alignSelf: "flex-start", borderRadius: 12, borderWidth: 1,
    paddingHorizontal: 12, paddingVertical: 8, maxWidth: "85%",
  },
  iconRow: { flexDirection: "row", alignItems: "center", gap: 6 },
  label: { fontSize: 12, fontWeight: "600" },
  dataBlock: { borderTopWidth: 1, marginTop: 7, paddingTop: 7, gap: 4 },
  dataRow: { flexDirection: "row", justifyContent: "space-between", gap: 10 },
  dataKey: { fontSize: 10, fontWeight: "600", textTransform: "capitalize" },
  dataVal: { fontSize: 11, fontWeight: "500", textAlign: "right", flexShrink: 1 },
});

// ─── MEMORY PANEL ────────────────────────────────────────────────────────
function MemoryPanel({ visible, onClose, c, memories }: {
  visible: boolean;
  onClose: () => void;
  c: ReturnType<typeof useThemeColors>;
  memories: Array<{ id: string; content: string; category?: string }>;
}) {
  const CATEGORY_EMOJI: Record<string, string> = {
    goal: "🎯", habit: "📈", income: "💰", insight: "💡", preference: "⚙️",
  };

  return (
    <Modal visible={visible} transparent animationType="fade" onRequestClose={onClose}>
      <Pressable style={memStyle.overlay} onPress={onClose}>
        <Pressable style={[memStyle.panel, { backgroundColor: c.surface, borderColor: c.border }]} onPress={() => {}}>
          <View style={memStyle.header}>
            <View style={memStyle.headerLeft}>
              <Brain size={16} weight="fill" color={c.accent} />
              <Text style={[memStyle.title, { color: c.text1 }]}>Penny's Memory</Text>
            </View>
            <Pressable onPress={onClose} hitSlop={12}>
              <X size={16} weight="bold" color={c.text3} />
            </Pressable>
          </View>
          <Text style={[memStyle.subtitle, { color: c.text3 }]}>
            What Penny knows about you ({memories.length} memories)
          </Text>
          <ScrollView style={{ maxHeight: 280 }} showsVerticalScrollIndicator={false}>
            <View style={memStyle.items}>
              {memories.length === 0 ? (
                <Text style={[memStyle.itemText, { color: c.text3, textAlign: "center", paddingVertical: 16 }]}>
                  No memories yet. Start chatting and Penny will learn about you!
                </Text>
              ) : memories.map((item) => (
                <View key={item.id} style={[memStyle.item, { borderBottomColor: c.borderLight }]}>
                  <Text style={memStyle.emoji}>
                    {CATEGORY_EMOJI[item.category ?? ""] ?? "🧠"}
                  </Text>
                  <Text style={[memStyle.itemText, { color: c.text2 }]}>{item.content}</Text>
                </View>
              ))}
            </View>
          </ScrollView>
          <Text style={[memStyle.footer, { color: c.text3 }]}>
            Tell Penny more to improve insights
          </Text>
        </Pressable>
      </Pressable>
    </Modal>
  );
}
const memStyle = StyleSheet.create({
  overlay: {
    flex: 1, backgroundColor: "rgba(0,0,0,0.6)",
    alignItems: "center", justifyContent: "flex-end", padding: 16,
  },
  panel: {
    width: "100%", borderRadius: 24, borderWidth: 1,
    padding: 20, paddingBottom: 28,
  },
  header: {
    flexDirection: "row", justifyContent: "space-between",
    alignItems: "center", marginBottom: 4,
  },
  headerLeft: { flexDirection: "row", alignItems: "center", gap: 8 },
  title: { fontSize: 16, fontWeight: "700" },
  subtitle: { fontSize: 12, marginBottom: 16 },
  items: { gap: 0 },
  item: {
    flexDirection: "row", alignItems: "center", gap: 12,
    paddingVertical: 12, borderBottomWidth: 1,
  },
  emoji: { fontSize: 18 },
  itemText: { fontSize: 14, fontWeight: "500", flex: 1 },
  footer: { fontSize: 11, textAlign: "center", marginTop: 16 },
});

// ─── TODAY SUMMARY CARD ──────────────────────────────────────────────────
function TodaySummaryCard({
  c,
  todaySpend,
  topCategory,
  totalSpent,
  monthlyIncome,
}: {
  c: ReturnType<typeof useThemeColors>;
  todaySpend?: number;
  topCategory?: string;
  totalSpent?: number;
  monthlyIncome?: number;
}) {
  const savingsRate = monthlyIncome && totalSpent
    ? Math.max(0, Math.round(((monthlyIncome - totalSpent) / monthlyIncome) * 100))
    : null;

  return (
    <View style={[summCard.wrap, { backgroundColor: c.surface2, borderColor: c.borderSubtle }]}>
      <View style={summCard.row}>
        <View style={summCard.stat}>
          <Text style={[summCard.statVal, { color: c.text1 }]}>
            {todaySpend != null ? `₹${todaySpend.toLocaleString("en-IN")}` : "—"}
          </Text>
          <Text style={[summCard.statKey, { color: c.text3 }]}>Today</Text>
        </View>
        <View style={[summCard.divider, { backgroundColor: c.borderSubtle }]} />
        <View style={summCard.stat}>
          <Text style={[summCard.statVal, { color: c.text1 }]} numberOfLines={1}>
            {topCategory ?? "—"}
          </Text>
          <Text style={[summCard.statKey, { color: c.text3 }]}>Top</Text>
        </View>
        <View style={[summCard.divider, { backgroundColor: c.borderSubtle }]} />
        <View style={summCard.stat}>
          <Text style={[summCard.statVal, { color: c.text1 }]}>
            {totalSpent != null ? `₹${totalSpent.toLocaleString("en-IN")}` : "—"}
          </Text>
          <Text style={[summCard.statKey, { color: c.text3 }]}>Month</Text>
        </View>
        <View style={[summCard.divider, { backgroundColor: c.borderSubtle }]} />
        <View style={summCard.stat}>
          <Text style={[summCard.statVal, { color: savingsRate != null && savingsRate > 0 ? c.accent : c.text1 }]}>
            {savingsRate != null ? `${savingsRate}%` : "—"}
          </Text>
          <Text style={[summCard.statKey, { color: c.text3 }]}>Saved</Text>
        </View>
      </View>
    </View>
  );
}
const summCard = StyleSheet.create({
  wrap: {
    borderRadius: 14, borderWidth: 1, paddingVertical: 12, paddingHorizontal: 4,
    marginBottom: 4,
  },
  row: { flexDirection: "row", alignItems: "center" },
  stat: { flex: 1, alignItems: "center" },
  statVal: { fontSize: 14, fontWeight: "700", letterSpacing: -0.3 },
  statKey: { fontSize: 10, marginTop: 2, fontWeight: "500" },
  divider: { width: 1, height: 28 },
});

// ─── VOICE BUTTON ─────────────────────────────────────────────────────────
function VoiceButton({ onPress, c }: { onPress: () => void; c: ReturnType<typeof useThemeColors> }) {
  const pulse = useRef(new Animated.Value(1)).current;

  useEffect(() => {
    Animated.loop(
      Animated.sequence([
        Animated.timing(pulse, { toValue: 1.12, duration: 900, useNativeDriver: true }),
        Animated.timing(pulse, { toValue: 1, duration: 900, useNativeDriver: true }),
      ])
    ).start();
  }, []);

  return (
    <Pressable onPress={onPress} style={voiceBtn.wrap}>
      <Animated.View style={[voiceBtn.glow, { backgroundColor: c.accentGlow, transform: [{ scale: pulse }] }]} />
      <View style={[voiceBtn.btn, { backgroundColor: c.surface3, borderColor: c.border }]}>
        <Microphone size={18} weight="fill" color={c.accent} />
      </View>
    </Pressable>
  );
}
const voiceBtn = StyleSheet.create({
  wrap: { alignItems: "center", justifyContent: "center", width: 44, height: 44 },
  glow: { position: "absolute", width: 44, height: 44, borderRadius: 22 },
  btn: {
    width: 40, height: 40, borderRadius: 20,
    alignItems: "center", justifyContent: "center", borderWidth: 1,
  },
});

// ─── WELCOME STATE ────────────────────────────────────────────────────────
function WelcomeState({
  suggestions,
  onSuggestion,
  onMemory,
  c,
  memoriesCount,
  todaySpend,
  topCategory,
  totalSpent,
  monthlyIncome,
}: {
  suggestions: string[];
  onSuggestion: (s: string) => void;
  onMemory: () => void;
  c: ReturnType<typeof useThemeColors>;
  memoriesCount: number;
  todaySpend?: number;
  topCategory?: string;
  totalSpent?: number;
  monthlyIncome?: number;
}) {
  return (
    <View style={welcomeStyle.wrap}>
      {/* Avatar + name */}
      <View style={welcomeStyle.avatarWrap}>
        <View style={[welcomeStyle.avatarRing, { borderColor: c.border }]}>
          <View style={[welcomeStyle.avatarInner, { backgroundColor: c.surface2 }]}>
            <Sparkle size={28} weight="fill" color={c.accent} />
          </View>
        </View>
        <View style={[welcomeStyle.statusDot, { backgroundColor: c.accent }]} />
      </View>

      <Text style={[welcomeStyle.name, { color: c.text1 }]}>Penny</Text>
      <Text style={[welcomeStyle.tagline, { color: c.text3 }]}>Your financial brain</Text>

      {/* Today summary */}
      <TodaySummaryCard
        c={c}
        todaySpend={todaySpend}
        topCategory={topCategory}
        totalSpent={totalSpent}
        monthlyIncome={monthlyIncome}
      />

      {/* Memory button */}
      <Pressable
        style={[welcomeStyle.memBtn, { backgroundColor: c.surface2, borderColor: c.borderSubtle }]}
        onPress={onMemory}
      >
        <Brain size={14} weight="fill" color={c.accent} />
        <Text style={[welcomeStyle.memBtnText, { color: c.text2 }]}>
          {memoriesCount > 0 ? `${memoriesCount} things remembered` : "No memories yet"}
        </Text>
        <Text style={[welcomeStyle.memBtnArrow, { color: c.text3 }]}>›</Text>
      </Pressable>

      {/* Suggestions */}
      <Text style={[welcomeStyle.sugLabel, { color: c.text3 }]}>QUICK ACTIONS</Text>
      <View style={welcomeStyle.pillGrid}>
        {suggestions.map((s) => (
          <SuggestionPill key={s} label={s} onPress={() => onSuggestion(s)} c={c} />
        ))}
      </View>
    </View>
  );
}

const welcomeStyle = StyleSheet.create({
  wrap: { alignItems: "center", paddingVertical: 24, gap: 12, paddingHorizontal: 4 },
  avatarWrap: { position: "relative", marginBottom: 4 },
  avatarRing: {
    width: 72, height: 72, borderRadius: 36,
    borderWidth: 1, alignItems: "center", justifyContent: "center",
  },
  avatarInner: {
    width: 62, height: 62, borderRadius: 31,
    alignItems: "center", justifyContent: "center",
  },
  statusDot: {
    position: "absolute", bottom: 3, right: 3,
    width: 12, height: 12, borderRadius: 6,
    borderWidth: 2, borderColor: "#0B0F0C",
  },
  name: { fontSize: 22, fontWeight: "700", letterSpacing: -0.5 },
  tagline: { fontSize: 13, marginTop: -4 },
  memBtn: {
    flexDirection: "row", alignItems: "center", gap: 8,
    paddingHorizontal: 16, paddingVertical: 10,
    borderRadius: 12, borderWidth: 1, alignSelf: "stretch",
  },
  memBtnText: { flex: 1, fontSize: 13, fontWeight: "500" },
  memBtnArrow: { fontSize: 16, fontWeight: "600" },
  sugLabel: { fontSize: 10, fontWeight: "700", letterSpacing: 1, alignSelf: "flex-start", marginTop: 4 },
  pillGrid: {
    flexDirection: "row", flexWrap: "wrap", gap: 8, justifyContent: "flex-start",
  },
});

// ─── MAIN CHAT SCREEN ────────────────────────────────────────────────────
export default function ChatScreen() {
  const c = useThemeColors();
  const { t } = useI18n();
  const scrollRef = useRef<ScrollView>(null);
  const qc = useQueryClient();
  const [inputText, setInputText] = useState("");
  const [memoryOpen, setMemoryOpen] = useState(false);

  // Fetch real summary data
  const { data: insightData } = useQuery({
    queryKey: ["insights"],
    queryFn: async () => {
      const res = await api.insights.$get();
      return res.ok ? res.json() : null;
    },
    staleTime: 30_000,
  });

  // Fetch real memories
  const { data: memoriesData } = useQuery({
    queryKey: ["memories"],
    queryFn: async () => {
      const res = await api.memories.$get();
      return res.ok ? res.json() : { memories: [], count: 0 };
    },
    staleTime: 60_000,
  });

  const summary = (insightData as any)?.summary;
  const todaySpend: number | undefined = summary?.todaySpend;
  const totalSpent: number | undefined = summary?.totalSpent;
  const catData: Record<string, number> = summary?.categoryTotals ?? {};
  const topCategory: string | undefined = Object.keys(catData).sort((a, b) => catData[b] - catData[a])[0];
  const monthlyIncome: number | undefined = undefined; // fetched separately via profile tool

  const memories: Array<{ id: string; content: string; category?: string }> =
    (memoriesData as any)?.memories ?? [];
  const memoriesCount = memories.length;

  const { messages, sendMessage, status, error, setMessages } = useChat({
    onError: (e: Error) => console.error("[Penny Chat Error]", e?.message, e),
    // Custom transport: bypasses response.body entirely.
    // Hermes/RN doesn't expose a real ReadableStream on fetch responses.
    // We fetch, read as text, parse SSE manually, enqueue parsed chunks.
    transport: {
      async sendMessages({ messages: msgs, body, headers: extraHeaders, abortSignal }: any) {
        const token = await storage.get(SESSION_KEY);
        const reqHeaders: Record<string, string> = {
          "Content-Type": "application/json",
          ...(extraHeaders ?? {}),
        };
        if (token) reqHeaders["Authorization"] = `Bearer ${token}`;
        if (baseUrl) {
          reqHeaders["Origin"] = baseUrl;
          reqHeaders["X-Mobile-Client"] = "expo";
        }

        const res = await fetch(`${baseUrl}/api/chat/messages`, {
          method: "POST",
          headers: reqHeaders,
          credentials: "omit",
          signal: abortSignal,
          body: JSON.stringify({ messages: msgs, ...body }),
        });

        if (!res.ok) {
          const errText = await res.text().catch(() => "");
          throw new Error(errText || `HTTP ${res.status}`);
        }

        // Read entire SSE response as text — no response.body needed
        const text = await res.text();

        // Parse SSE "data: {...}" lines
        const chunks: any[] = [];
        for (const line of text.split("\n")) {
          const trimmed = line.trim();
          if (!trimmed.startsWith("data:")) continue;
          const jsonStr = trimmed.slice(5).trim();
          if (!jsonStr || jsonStr === "[DONE]") continue;
          try { chunks.push(JSON.parse(jsonStr)); } catch { /* skip */ }
        }

        // Return ReadableStream<UIMessageChunk> from the polyfill (has full pipeThrough support)
        return new PolyReadableStream({
          start(controller) {
            for (const chunk of chunks) controller.enqueue(chunk);
            controller.close();
          },
        }) as unknown as ReadableStream<any>;
      },
      async reconnectToStream() { return null; },
    } as any,
    onFinish: () => {
      qc.invalidateQueries({ queryKey: ["transactions"] });
      qc.invalidateQueries({ queryKey: ["goals"] });
      qc.invalidateQueries({ queryKey: ["subscriptions"] });
      qc.invalidateQueries({ queryKey: ["insights"] });
    },
  });

  const isStreaming = status === "streaming" || status === "submitted";

  useEffect(() => {
    setTimeout(() => scrollRef.current?.scrollToEnd({ animated: true }), 100);
  }, [messages.length, isStreaming]);

  const handleSend = useCallback(() => {
    const text = inputText.trim();
    if (!text || isStreaming) return;
    sendMessage({ text });
    setInputText("");
  }, [inputText, isStreaming, sendMessage]);

  const handleSuggestion = useCallback(
    (text: string) => {
      if (isStreaming) return;
      sendMessage({ text });
    },
    [isStreaming, sendMessage]
  );

  const suggestions = [
    t("chatSug1"),
    t("chatSug2"),
    t("chatSug3"),
    t("chatSug4"),
    t("chatSug5"),
  ];

  const isEmpty = messages.length === 0;

  return (
    <SafeAreaView style={[styles.root, { backgroundColor: c.bg }]} edges={["top"]}>
      {/* ── Header ─────────────────────────────────────────────────────── */}
      <View style={[styles.header, { borderBottomColor: c.borderLight }]}>
        <View style={styles.headerLeft}>
          <View style={[styles.headerAvatar, { backgroundColor: c.surface2, borderColor: c.border }]}>
            <Sparkle size={14} weight="fill" color={c.accent} />
          </View>
          <View>
            <Text style={[styles.headerName, { color: c.text1 }]}>Penny</Text>
            <View style={styles.headerStatusRow}>
              <View style={[styles.statusDot, { backgroundColor: c.accent }]} />
              <Text style={[styles.headerStatus, { color: c.text3 }]}>Your financial brain</Text>
            </View>
          </View>
        </View>
        <View style={styles.headerActions}>
          <Pressable
            style={[styles.headerBtn, { backgroundColor: c.surface2, borderColor: c.borderSubtle }]}
            onPress={() => setMemoryOpen(true)}
            hitSlop={8}
          >
            <Brain size={15} weight="fill" color={c.accent} />
          </Pressable>
          {!isEmpty && (
            <Pressable
              style={[styles.headerBtn, { backgroundColor: c.surface2, borderColor: c.borderSubtle }]}
              onPress={() => setMessages([])}
              hitSlop={8}
            >
              <ArrowsClockwise size={15} weight="bold" color={c.text3} />
            </Pressable>
          )}
        </View>
      </View>

      <KeyboardAvoidingView
        style={{ flex: 1 }}
        behavior={Platform.OS === "ios" ? "padding" : "height"}
      >
        {/* ── Messages ───────────────────────────────────────────────── */}
        <ScrollView
          ref={scrollRef}
          style={{ flex: 1 }}
          contentContainerStyle={[
            styles.msgList,
            isEmpty && styles.msgListCenter,
          ]}
          keyboardShouldPersistTaps="handled"
          showsVerticalScrollIndicator={false}
        >
          {isEmpty ? (
            <WelcomeState
              suggestions={suggestions}
              onSuggestion={handleSuggestion}
              onMemory={() => setMemoryOpen(true)}
              c={c}
              memoriesCount={memoriesCount}
              todaySpend={todaySpend}
              topCategory={topCategory}
              totalSpent={totalSpent}
              monthlyIncome={monthlyIncome}
            />
          ) : (
            <>
              {messages.map((msg) => {
                const textParts = (msg.parts ?? []).filter((p: any) => p?.type === "text");
                const toolParts = (msg.parts ?? []).filter((p: any) => {
                  if (!p?.type || typeof p.type !== "string") return false;
                  if (!p.type.startsWith("tool-")) return false;
                  return (p as any).state === "result";
                });

                return (
                  <View key={msg.id}>
                    {textParts.map((part: any, i: number) => {
                      const partText = safeStr(part?.text);
                      if (!partText.trim()) return null;
                      return msg.role === "user" ? (
                        <UserBubble
                          key={`${msg.id}-t${i}`}
                          content={partText}
                          c={c}
                        />
                      ) : (
                        <AIBubble
                          key={`${msg.id}-t${i}`}
                          content={partText}
                          c={c}
                        />
                      );
                    })}
                    {toolParts.map((part, i) => (
                      <ToolResultChip
                        key={`${msg.id}-tool${i}`}
                        result={(part as any).result}
                        c={c}
                      />
                    ))}
                  </View>
                );
              })}
              {isStreaming && <TypingIndicator c={c} />}
              {error && (
                <Text style={[styles.errorText, { color: c.negative }]}>
                  {safeStr((error as any)?.message) || safeStr(error) || "Something went wrong. Try again."}
                </Text>
              )}
            </>
          )}
        </ScrollView>

        {/* ── Quick suggestions strip (active chat) ──────────────────── */}
        {!isEmpty && !isStreaming && (
          <ScrollView
            horizontal
            showsHorizontalScrollIndicator={false}
            contentContainerStyle={styles.quickRow}
            keyboardShouldPersistTaps="handled"
          >
            {suggestions.slice(0, 4).map((s) => (
              <SuggestionPill key={s} label={s} onPress={() => handleSuggestion(s)} c={c} />
            ))}
          </ScrollView>
        )}

        {/* ── Input bar ──────────────────────────────────────────────── */}
        <View style={[styles.inputBar, { backgroundColor: c.surface, borderTopColor: c.borderLight }]}>
          <VoiceButton onPress={() => {}} c={c} />
          <TextInput
            style={[
              styles.input,
              { backgroundColor: c.surface2, color: c.text1, borderColor: c.borderSubtle },
            ]}
            value={inputText}
            onChangeText={setInputText}
            placeholder={t("chatPlaceholder")}
            placeholderTextColor={c.text3}
            multiline
            maxLength={500}
            returnKeyType="send"
            onSubmitEditing={handleSend}
            blurOnSubmit={false}
            editable={!isStreaming}
          />
          <Pressable
            style={[
              styles.sendBtn,
              {
                backgroundColor:
                  inputText.trim() && !isStreaming ? c.accent : c.surface3,
              },
            ]}
            onPress={handleSend}
            disabled={!inputText.trim() || isStreaming}
          >
            {isStreaming ? (
              <ActivityIndicator size="small" color={c.text3} />
            ) : (
              <PaperPlaneTilt
                size={18}
                weight="fill"
                color={inputText.trim() ? "#0B0F0C" : c.text3}
              />
            )}
          </Pressable>
        </View>
      </KeyboardAvoidingView>

      {/* ── Memory panel ────────────────────────────────────────────── */}
      <MemoryPanel visible={memoryOpen} onClose={() => setMemoryOpen(false)} c={c} memories={memories} />
    </SafeAreaView>
  );
}

const styles = StyleSheet.create({
  root: { flex: 1 },

  header: {
    flexDirection: "row",
    alignItems: "center",
    justifyContent: "space-between",
    paddingHorizontal: 16,
    paddingVertical: 12,
    borderBottomWidth: 1,
  },
  headerLeft: { flexDirection: "row", alignItems: "center", gap: 10 },
  headerAvatar: {
    width: 34, height: 34, borderRadius: 17,
    alignItems: "center", justifyContent: "center", borderWidth: 1,
  },
  headerName: { fontSize: 15, fontWeight: "700" },
  headerStatusRow: { flexDirection: "row", alignItems: "center", gap: 5, marginTop: 1 },
  statusDot: { width: 6, height: 6, borderRadius: 3 },
  headerStatus: { fontSize: 11 },
  headerActions: { flexDirection: "row", gap: 8 },
  headerBtn: {
    width: 32, height: 32, borderRadius: 10,
    alignItems: "center", justifyContent: "center", borderWidth: 1,
  },

  msgList: {
    paddingHorizontal: 16,
    paddingVertical: 12,
    gap: 2,
  },
  msgListCenter: { flex: 1, justifyContent: "center" },

  errorText: {
    textAlign: "center", fontSize: 13, marginTop: 8, fontWeight: "500",
  },

  quickRow: {
    paddingHorizontal: 16,
    paddingVertical: 8,
    gap: 8,
  },

  inputBar: {
    flexDirection: "row",
    alignItems: "flex-end",
    paddingHorizontal: 12,
    paddingVertical: 10,
    borderTopWidth: 1,
    gap: 8,
  },
  input: {
    flex: 1,
    minHeight: 42,
    maxHeight: 110,
    borderRadius: 14,
    borderWidth: 1,
    paddingHorizontal: 14,
    paddingTop: 10,
    paddingBottom: 10,
    fontSize: 15,
    lineHeight: 21,
  },
  sendBtn: {
    width: 42, height: 42, borderRadius: 14,
    alignItems: "center", justifyContent: "center",
  },
});
