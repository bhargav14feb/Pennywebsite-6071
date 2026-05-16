/**
 * Penny Onboarding — train Penny from day 1
 * Collects: saving goals, subscriptions, monthly income
 * Luxury minimal dark UI
 */
import React, { useState, useRef } from "react";
import {
  View,
  Text,
  StyleSheet,
  Pressable,
  TextInput,
  ScrollView,
  Animated,
  Dimensions,
  KeyboardAvoidingView,
  Platform,
} from "react-native";
import { SafeAreaView } from "react-native-safe-area-context";
import { useRouter } from "expo-router";
import { Sparkle, ArrowRight, Check } from "phosphor-react-native";
import { useThemeColors } from "../lib/theme";
import { storage } from "../lib/storage";

const { width: SW } = Dimensions.get("window");

// ─── DATA ─────────────────────────────────────────────────────────────────

const SAVING_OPTIONS = [
  { id: "macbook", emoji: "💻", label: "Laptop / MacBook" },
  { id: "phone", emoji: "📱", label: "New Phone" },
  { id: "travel", emoji: "✈️", label: "Travel / Vacation" },
  { id: "emergency", emoji: "🛡️", label: "Emergency Fund" },
  { id: "investment", emoji: "📈", label: "Investments" },
  { id: "bike", emoji: "🏍️", label: "Vehicle" },
  { id: "home", emoji: "🏠", label: "Home / Rent" },
  { id: "education", emoji: "📚", label: "Education" },
];

const SUBSCRIPTION_OPTIONS = [
  { id: "netflix", emoji: "🎬", label: "Netflix" },
  { id: "spotify", emoji: "🎵", label: "Spotify" },
  { id: "youtube", emoji: "▶️", label: "YouTube Premium" },
  { id: "chatgpt", emoji: "✦", label: "ChatGPT Plus" },
  { id: "prime", emoji: "📦", label: "Amazon Prime" },
  { id: "hotstar", emoji: "⭐", label: "Hotstar" },
  { id: "swiggy", emoji: "🛵", label: "Swiggy One" },
  { id: "gym", emoji: "💪", label: "Gym" },
];

const INCOME_OPTIONS = [
  { id: "25k", label: "Under ₹25k" },
  { id: "50k", label: "₹25k – ₹50k" },
  { id: "1l", label: "₹50k – ₹1L" },
  { id: "2l", label: "₹1L – ₹2L" },
  { id: "2lplus", label: "₹2L+" },
];

// ─── COMPONENTS ───────────────────────────────────────────────────────────

function SelectChip({
  emoji,
  label,
  selected,
  onPress,
  c,
}: {
  emoji?: string;
  label: string;
  selected: boolean;
  onPress: () => void;
  c: ReturnType<typeof useThemeColors>;
}) {
  return (
    <Pressable
      onPress={onPress}
      style={[
        chip.wrap,
        {
          backgroundColor: selected ? c.accentDim : c.surface2,
          borderColor: selected ? c.accent : c.borderSubtle,
        },
      ]}
    >
      {emoji && <Text style={{ fontSize: 16 }}>{emoji}</Text>}
      <Text style={[chip.label, { color: selected ? c.accent : c.text2 }]}>{label}</Text>
      {selected && <Check size={12} weight="bold" color={c.accent} />}
    </Pressable>
  );
}

const chip = StyleSheet.create({
  wrap: {
    flexDirection: "row", alignItems: "center", gap: 6,
    paddingHorizontal: 14, paddingVertical: 10,
    borderRadius: 12, borderWidth: 1,
  },
  label: { fontSize: 13, fontWeight: "500" },
});

// ─── STEP SCREENS ────────────────────────────────────────────────────────

function Step1({ onNext }: { onNext: (goals: string[]) => void }) {
  const c = useThemeColors();
  const [selected, setSelected] = useState<string[]>([]);

  const toggle = (id: string) => {
    setSelected((prev) =>
      prev.includes(id) ? prev.filter((x) => x !== id) : [...prev, id]
    );
  };

  return (
    <View style={step.wrap}>
      <Text style={[step.eyebrow, { color: c.text3 }]}>Step 1 of 3</Text>
      <Text style={[step.title, { color: c.text1 }]}>What are you{"\n"}saving for?</Text>
      <Text style={[step.sub, { color: c.text3 }]}>
        Penny will track your progress automatically
      </Text>
      <View style={step.grid}>
        {SAVING_OPTIONS.map((opt) => (
          <SelectChip
            key={opt.id}
            emoji={opt.emoji}
            label={opt.label}
            selected={selected.includes(opt.id)}
            onPress={() => toggle(opt.id)}
            c={c}
          />
        ))}
      </View>
      <Pressable
        style={[step.nextBtn, { backgroundColor: c.accent }]}
        onPress={() => onNext(selected)}
      >
        <Text style={[step.nextText, { color: "#0B0F0C" }]}>Continue</Text>
        <ArrowRight size={16} weight="bold" color="#0B0F0C" />
      </Pressable>
    </View>
  );
}

function Step2({ onNext }: { onNext: (subs: string[]) => void }) {
  const c = useThemeColors();
  const [selected, setSelected] = useState<string[]>([]);

  const toggle = (id: string) => {
    setSelected((prev) =>
      prev.includes(id) ? prev.filter((x) => x !== id) : [...prev, id]
    );
  };

  return (
    <View style={step.wrap}>
      <Text style={[step.eyebrow, { color: c.text3 }]}>Step 2 of 3</Text>
      <Text style={[step.title, { color: c.text1 }]}>What subscriptions{"\n"}do you use?</Text>
      <Text style={[step.sub, { color: c.text3 }]}>
        Penny tracks renewals and spots unused ones
      </Text>
      <View style={step.grid}>
        {SUBSCRIPTION_OPTIONS.map((opt) => (
          <SelectChip
            key={opt.id}
            emoji={opt.emoji}
            label={opt.label}
            selected={selected.includes(opt.id)}
            onPress={() => toggle(opt.id)}
            c={c}
          />
        ))}
      </View>
      <Pressable
        style={[step.nextBtn, { backgroundColor: c.accent }]}
        onPress={() => onNext(selected)}
      >
        <Text style={[step.nextText, { color: "#0B0F0C" }]}>Continue</Text>
        <ArrowRight size={16} weight="bold" color="#0B0F0C" />
      </Pressable>
    </View>
  );
}

function Step3({ onDone }: { onDone: (income: string) => void }) {
  const c = useThemeColors();
  const [selected, setSelected] = useState<string>("");
  const [budgetText, setBudgetText] = useState("");

  return (
    <View style={step.wrap}>
      <Text style={[step.eyebrow, { color: c.text3 }]}>Step 3 of 3</Text>
      <Text style={[step.title, { color: c.text1 }]}>Monthly income?</Text>
      <Text style={[step.sub, { color: c.text3 }]}>
        Penny uses this to give smarter insights
      </Text>
      <View style={{ gap: 8, marginBottom: 20 }}>
        {INCOME_OPTIONS.map((opt) => (
          <Pressable
            key={opt.id}
            onPress={() => setSelected(opt.id)}
            style={[
              incStyle.row,
              {
                backgroundColor: selected === opt.id ? c.accentDim : c.surface2,
                borderColor: selected === opt.id ? c.accent : c.borderSubtle,
              },
            ]}
          >
            <Text style={[incStyle.label, { color: selected === opt.id ? c.accent : c.text2 }]}>
              {opt.label}
            </Text>
            {selected === opt.id && <Check size={14} weight="bold" color={c.accent} />}
          </Pressable>
        ))}
      </View>
      <Text style={[step.sub, { color: c.text3 }]}>Food budget / month (optional)</Text>
      <TextInput
        style={[
          incStyle.input,
          { backgroundColor: c.surface2, color: c.text1, borderColor: c.borderSubtle },
        ]}
        placeholder="e.g. ₹5,000"
        placeholderTextColor={c.text3}
        keyboardType="numeric"
        value={budgetText}
        onChangeText={setBudgetText}
      />
      <Pressable
        style={[step.nextBtn, { backgroundColor: c.accent, opacity: selected ? 1 : 0.5 }]}
        onPress={() => selected && onDone(selected)}
        disabled={!selected}
      >
        <Text style={[step.nextText, { color: "#0B0F0C" }]}>Meet Penny →</Text>
      </Pressable>
    </View>
  );
}

const incStyle = StyleSheet.create({
  row: {
    flexDirection: "row", alignItems: "center", justifyContent: "space-between",
    paddingHorizontal: 16, paddingVertical: 14, borderRadius: 12, borderWidth: 1,
  },
  label: { fontSize: 14, fontWeight: "500" },
  input: {
    borderRadius: 12, borderWidth: 1,
    paddingHorizontal: 14, paddingVertical: 12,
    fontSize: 15, marginBottom: 20,
  },
});

const step = StyleSheet.create({
  wrap: { flex: 1, paddingHorizontal: 24, paddingTop: 8 },
  eyebrow: { fontSize: 11, fontWeight: "700", letterSpacing: 1, marginBottom: 8 },
  title: { fontSize: 28, fontWeight: "700", letterSpacing: -0.8, lineHeight: 36, marginBottom: 8 },
  sub: { fontSize: 13, lineHeight: 20, marginBottom: 24 },
  grid: { flexDirection: "row", flexWrap: "wrap", gap: 8, marginBottom: 24 },
  nextBtn: {
    flexDirection: "row", alignItems: "center", justifyContent: "center",
    gap: 8, paddingVertical: 15, borderRadius: 16, marginTop: "auto",
  },
  nextText: { fontSize: 16, fontWeight: "700" },
});

// ─── INTRO SLIDE ─────────────────────────────────────────────────────────

function IntroSlide({ onStart, c }: { onStart: () => void; c: ReturnType<typeof useThemeColors> }) {
  return (
    <View style={intro.wrap}>
      <View style={[intro.orbOuter, { borderColor: c.border }]}>
        <View style={[intro.orbInner, { backgroundColor: c.surface2 }]}>
          <Sparkle size={40} weight="fill" color={c.accent} />
        </View>
      </View>
      <Text style={[intro.headline, { color: c.text1 }]}>Meet Penny</Text>
      <Text style={[intro.body, { color: c.text3 }]}>
        Your personal finance AI.{"\n"}
        Tell Penny what you spend.{"\n"}
        She'll track, analyse, and help you save.
      </Text>
      <View style={[intro.divider, { backgroundColor: c.borderSubtle }]} />
      <View style={intro.features}>
        {[
          ["💬", "Chat to log expenses instantly"],
          ["🧠", "Remembers your goals & habits"],
          ["📊", "Weekly spending insights"],
          ["🔔", "Subscription renewal alerts"],
        ].map(([icon, text], i) => (
          <View key={i} style={intro.featureRow}>
            <Text style={{ fontSize: 18 }}>{icon}</Text>
            <Text style={[intro.featureText, { color: c.text2 }]}>{text}</Text>
          </View>
        ))}
      </View>
      <Pressable style={[intro.btn, { backgroundColor: c.accent }]} onPress={onStart}>
        <Text style={[intro.btnText, { color: "#0B0F0C" }]}>Get Started</Text>
        <ArrowRight size={18} weight="bold" color="#0B0F0C" />
      </Pressable>
    </View>
  );
}

const intro = StyleSheet.create({
  wrap: { flex: 1, alignItems: "center", justifyContent: "center", paddingHorizontal: 32, paddingVertical: 24, gap: 16 },
  orbOuter: {
    width: 96, height: 96, borderRadius: 48,
    borderWidth: 1, alignItems: "center", justifyContent: "center",
  },
  orbInner: {
    width: 82, height: 82, borderRadius: 41,
    alignItems: "center", justifyContent: "center",
  },
  headline: { fontSize: 34, fontWeight: "700", letterSpacing: -1.2, textAlign: "center" },
  body: { fontSize: 15, lineHeight: 24, textAlign: "center" },
  divider: { width: "100%", height: 1 },
  features: { width: "100%", gap: 12 },
  featureRow: { flexDirection: "row", alignItems: "center", gap: 12 },
  featureText: { fontSize: 14, fontWeight: "500", flex: 1 },
  btn: {
    flexDirection: "row", alignItems: "center", justifyContent: "center",
    gap: 8, width: "100%", paddingVertical: 16, borderRadius: 16, marginTop: 8,
  },
  btnText: { fontSize: 16, fontWeight: "700" },
});

// ─── MAIN ────────────────────────────────────────────────────────────────

const ONBOARDING_KEY = "penny_onboarding_done";

export default function OnboardingScreen() {
  const c = useThemeColors();
  const router = useRouter();
  const [screen, setScreen] = useState<"intro" | "step1" | "step2" | "step3">("intro");
  const fadeAnim = useRef(new Animated.Value(1)).current;

  const transition = (next: typeof screen) => {
    Animated.sequence([
      Animated.timing(fadeAnim, { toValue: 0, duration: 180, useNativeDriver: true }),
      Animated.timing(fadeAnim, { toValue: 1, duration: 220, useNativeDriver: true }),
    ]).start();
    setTimeout(() => setScreen(next), 180);
  };

  const handleDone = async (income: string) => {
    await storage.set(ONBOARDING_KEY, "true");
    router.replace("/(tabs)");
  };

  return (
    <SafeAreaView style={[styles.root, { backgroundColor: c.bg }]}>
      <KeyboardAvoidingView style={{ flex: 1 }} behavior={Platform.OS === "ios" ? "padding" : "height"}>
        <ScrollView
          contentContainerStyle={{ flexGrow: 1 }}
          keyboardShouldPersistTaps="handled"
          showsVerticalScrollIndicator={false}
        >
          {/* Progress dots */}
          {screen !== "intro" && (
            <View style={styles.progress}>
              {(["step1", "step2", "step3"] as const).map((s, i) => (
                <View
                  key={i}
                  style={[
                    styles.dot,
                    {
                      backgroundColor:
                        screen === s ? c.accent
                        : i < ["step1", "step2", "step3"].indexOf(screen) ? c.accentDim
                        : c.surface3,
                      width: screen === s ? 20 : 6,
                    },
                  ]}
                />
              ))}
            </View>
          )}

          <Animated.View style={{ flex: 1, opacity: fadeAnim }}>
            {screen === "intro" && (
              <IntroSlide onStart={() => transition("step1")} c={c} />
            )}
            {screen === "step1" && (
              <Step1 onNext={(goals) => transition("step2")} />
            )}
            {screen === "step2" && (
              <Step2 onNext={(subs) => transition("step3")} />
            )}
            {screen === "step3" && (
              <Step3 onDone={handleDone} />
            )}
          </Animated.View>
        </ScrollView>
      </KeyboardAvoidingView>
    </SafeAreaView>
  );
}

const styles = StyleSheet.create({
  root: { flex: 1 },
  progress: {
    flexDirection: "row", alignItems: "center", justifyContent: "center",
    gap: 6, paddingTop: 16, paddingBottom: 8,
  },
  dot: { height: 6, borderRadius: 3 },
});
