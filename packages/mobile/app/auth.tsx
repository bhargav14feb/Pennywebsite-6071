/**
 * Penny — Luxury Auth / Onboarding Screen
 * Aesthetic: Apple Wallet × Revolut × Arc Browser
 * Flow:
 *   Sign In:  email → PIN enter
 *   Sign Up:  email → name → income → savings % → PIN set → PIN confirm
 */
import {
  View,
  Text,
  TextInput,
  Pressable,
  StyleSheet,
  ActivityIndicator,
  Animated,
  Easing,
  Dimensions,
  KeyboardAvoidingView,
  Platform,
  ScrollView,
} from "react-native";
import { SafeAreaView } from "react-native-safe-area-context";
import { useState, useRef, useEffect } from "react";
import { LinearGradient } from "expo-linear-gradient";
import { authClient } from "../lib/auth";
import { api } from "../lib/api";
import { useI18n } from "../lib/i18n";

const { width: SW, height: SH } = Dimensions.get("window");

// ─── Palette (fixed luxury dark — auth always dark) ──────────────────────────
const C = {
  bg:         "#080C09",
  surface:    "#111614",
  surface2:   "#171D18",
  surface3:   "#1E261F",
  accent:     "#7DD4A0",
  accentDim:  "rgba(125,212,160,0.12)",
  accentGlow: "rgba(125,212,160,0.08)",
  text1:      "#F0F2EF",
  text2:      "#B8C4B9",
  text3:      "#5A6B5C",
  border:     "rgba(125,212,160,0.10)",
  negative:   "#F07070",
};

type Step =
  | "welcome"
  | "email"
  | "name"
  | "income"
  | "savings"
  | "pin-set"
  | "pin-confirm"
  | "pin-enter";

const PIN_LEN = 4;

// ─── Dot display ─────────────────────────────────────────────────────────────
function PinDots({ filled, shake }: { filled: number; shake: Animated.Value }) {
  return (
    <Animated.View
      style={[
        styles.dotsRow,
        {
          transform: [
            {
              translateX: shake.interpolate({
                inputRange: [0, 0.15, 0.35, 0.55, 0.75, 1],
                outputRange: [0, -12, 12, -12, 12, 0],
              }),
            },
          ],
        },
      ]}
    >
      {Array.from({ length: PIN_LEN }).map((_, i) => (
        <Animated.View
          key={i}
          style={[
            styles.dot,
            i < filled
              ? { backgroundColor: C.accent, borderColor: C.accent, transform: [{ scale: 1.15 }] }
              : { backgroundColor: "transparent", borderColor: C.text3 },
          ]}
        />
      ))}
    </Animated.View>
  );
}

// ─── Premium num pad ─────────────────────────────────────────────────────────
function NumPad({ onPress, onDelete }: { onPress: (d: string) => void; onDelete: () => void }) {
  const keys = ["1","2","3","4","5","6","7","8","9","","0","⌫"];
  const pressAnim = useRef(keys.map(() => new Animated.Value(1))).current;

  function handlePress(k: string, idx: number) {
    Animated.sequence([
      Animated.timing(pressAnim[idx], { toValue: 0.88, duration: 60, useNativeDriver: true }),
      Animated.timing(pressAnim[idx], { toValue: 1, duration: 100, useNativeDriver: true }),
    ]).start();
    if (k === "⌫") onDelete();
    else onPress(k);
  }

  return (
    <View style={styles.pad}>
      {keys.map((k, i) => {
        if (k === "") return <View key={i} style={styles.padCell} />;
        const isDelete = k === "⌫";
        return (
          <Animated.View
            key={i}
            style={[styles.padCell, { transform: [{ scale: pressAnim[i] }] }]}
          >
            <Pressable
              style={({ pressed }) => [
                styles.padBtn,
                {
                  backgroundColor: pressed ? C.surface3 : C.surface2,
                  borderColor: C.border,
                },
              ]}
              onPress={() => handlePress(k, i)}
            >
              <Text style={[styles.padKey, { color: isDelete ? C.text3 : C.text1 }]}>{k}</Text>
            </Pressable>
          </Animated.View>
        );
      })}
    </View>
  );
}

// ─── Savings % option ─────────────────────────────────────────────────────────
function SavingsOption({
  label, value, desc, selected, onSelect,
}: {
  label: string; value: number; desc: string; selected: boolean; onSelect: () => void;
}) {
  return (
    <Pressable
      style={[
        styles.savingsOpt,
        selected && { borderColor: C.accent, backgroundColor: C.accentDim },
        !selected && { borderColor: C.border, backgroundColor: C.surface2 },
      ]}
      onPress={onSelect}
    >
      <Text style={[styles.savingsOptLabel, { color: selected ? C.accent : C.text1 }]}>{label}</Text>
      <Text style={[styles.savingsOptDesc, { color: selected ? C.text2 : C.text3 }]}>{desc}</Text>
    </Pressable>
  );
}

// ─── Main ─────────────────────────────────────────────────────────────────────
export default function AuthScreen() {
  const { t } = useI18n();
  const [mode, setMode] = useState<"signin" | "signup">("signin");
  const [step, setStep] = useState<Step>("welcome");

  const [email, setEmail]     = useState("");
  const [name, setName]       = useState("");
  const [income, setIncome]   = useState("");
  const [savings, setSavings] = useState<number>(20);
  const [pin, setPin]         = useState("");
  const [pinFirst, setPinFirst] = useState("");

  const [loading, setLoading] = useState(false);
  const [error, setError]     = useState("");

  const shake = useRef(new Animated.Value(0)).current;
  const fadeAnim = useRef(new Animated.Value(0)).current;
  const slideAnim = useRef(new Animated.Value(20)).current;

  // Animate each step transition
  useEffect(() => {
    fadeAnim.setValue(0);
    slideAnim.setValue(16);
    Animated.parallel([
      Animated.timing(fadeAnim, { toValue: 1, duration: 280, useNativeDriver: true }),
      Animated.timing(slideAnim, { toValue: 0, duration: 280, easing: Easing.out(Easing.cubic), useNativeDriver: true }),
    ]).start();
  }, [step]);

  useEffect(() => {
    setStep("welcome");
    setEmail(""); setName(""); setIncome(""); setSavings(20);
    setPin(""); setPinFirst(""); setError("");
  }, [mode]);

  function doShake(msg: string) {
    setError(msg);
    setPin("");
    Animated.sequence([
      Animated.timing(shake, { toValue: 1, duration: 450, easing: Easing.linear, useNativeDriver: true }),
      Animated.timing(shake, { toValue: 0, duration: 0, useNativeDriver: true }),
    ]).start();
  }

  function nextStep() {
    const map: Partial<Record<Step, Step>> = {
      welcome: "email",
      email: mode === "signup" ? "name" : "pin-enter",
      name: "income",
      income: "savings",
      savings: "pin-set",
    };
    const next = map[step];
    if (next) setStep(next);
  }

  async function handleEmailNext() {
    const e = email.trim().toLowerCase();
    if (!e || !e.includes("@")) { setError(t("authInvalidEmail")); return; }
    setError("");
    setStep(mode === "signup" ? "name" : "pin-enter");
  }

  function handleNameNext() {
    if (!name.trim()) { setError(t("authNameRequired")); return; }
    setError("");
    setStep("income");
  }

  function handleIncomeNext() {
    setError("");
    setStep("savings");
  }

  function handleSavingsNext() {
    setStep("pin-set");
  }

  function handleDigit(d: string) {
    if (pin.length >= PIN_LEN) return;
    const next = pin + d;
    setPin(next);
    setError("");
    if (next.length === PIN_LEN) {
      setTimeout(() => handlePinComplete(next), 150);
    }
  }

  function handleDelete() {
    setPin(p => p.slice(0, -1));
    setError("");
  }

  async function handlePinComplete(entered: string) {
    if (step === "pin-set") {
      setPinFirst(entered);
      setPin("");
      setStep("pin-confirm");
      return;
    }

    if (step === "pin-confirm") {
      if (entered !== pinFirst) {
        doShake(t("authInvalidPIN") + " — try again");
        setPinFirst("");
        setStep("pin-set");
        return;
      }
      setLoading(true);
      const res = await authClient.signUp.email({
        name: name.trim(),
        email: email.trim().toLowerCase(),
        password: `pin:${entered}`,
      });
      if (res.error) {
        setLoading(false);
        doShake(res.error.message ?? t("authErrorCreating"));
        return;
      }
      // Save financial profile
      try {
        await (api.profile as any).$post({
          json: {
            monthlyIncome: income ? parseFloat(income) : null,
            savingsGoalPct: savings,
            onboardingComplete: true,
          },
        });
      } catch {}
      setLoading(false);
      // AuthGate handles redirect
      return;
    }

    if (step === "pin-enter") {
      setLoading(true);
      const res = await authClient.signIn.email({
        email: email.trim().toLowerCase(),
        password: `pin:${entered}`,
      });
      setLoading(false);
      if (res.error) {
        // Show the actual error message (network error, wrong PIN, etc.)
        doShake(res.error.message || t("authErrorSignIn"));
        return;
      }
      // AuthGate handles redirect
    }
  }

  const isPinStep = step === "pin-set" || step === "pin-confirm" || step === "pin-enter";

  const stepTitles: Record<Step, string> = {
    welcome:      "",
    email:        mode === "signin" ? t("authSignIn") : t("authCreateAccount"),
    name:         t("authSetupProfile"),
    income:       t("authSetupProfile"),
    savings:      t("authSavingsGoal"),
    "pin-set":    t("authSetupPIN"),
    "pin-confirm":t("authSetupPIN"),
    "pin-enter":  t("authSignIn"),
  };

  const stepSubs: Partial<Record<Step, string>> = {
    email:        mode === "signin" ? t("authWelcomeSub") : t("authSetupProfileSub"),
    name:         t("authSetupProfileSub"),
    income:       t("authSetupProfileSub"),
    savings:      t("authSavingsGoalSub"),
    "pin-set":    t("authSetupPINSub"),
    "pin-confirm":t("authSetupPINSub"),
    "pin-enter":  t("authWelcomeSub"),
  };

  return (
    <LinearGradient
      colors={[C.bg, "#0A110B", C.bg]}
      start={{ x: 0, y: 0 }}
      end={{ x: 1, y: 1 }}
      style={styles.grad}
    >
      {/* Background glow */}
      <View style={styles.glow1} />
      <View style={styles.glow2} />

      <SafeAreaView style={styles.safe}>
        <KeyboardAvoidingView
          style={{ flex: 1 }}
          behavior={Platform.OS === "ios" ? "padding" : "height"}
          keyboardVerticalOffset={20}
        >
          <ScrollView
            style={{ flex: 1 }}
            contentContainerStyle={styles.scroll}
            showsVerticalScrollIndicator={false}
            keyboardShouldPersistTaps="handled"
          >
            {/* Logo */}
            <View style={styles.logoArea}>
              <View style={styles.logoRing}>
                <Text style={styles.logoSymbol}>₹</Text>
              </View>
              <Text style={styles.logoName}>Penny</Text>
              {step === "welcome" && (
                <Text style={styles.tagline}>Your personal{"\n"}financial intelligence.</Text>
              )}
            </View>

            {/* Welcome screen */}
            {step === "welcome" && (
              <Animated.View style={[styles.contentBox, { opacity: fadeAnim, transform: [{ translateY: slideAnim }] }]}>
                <Pressable
                  style={styles.primaryBtn}
                  onPress={() => { setMode("signin"); setStep("email"); }}
                >
                  <Text style={styles.primaryBtnText}>{t("authSignIn")}</Text>
                </Pressable>
                <Pressable
                  style={styles.secondaryBtn}
                  onPress={() => { setMode("signup"); setStep("email"); }}
                >
                  <Text style={styles.secondaryBtnText}>{t("authCreateAccount")}</Text>
                </Pressable>
                <Text style={styles.disclaimerText}>
                  Bank-grade security. Your data stays private.
                </Text>
              </Animated.View>
            )}

            {/* Non-PIN steps */}
            {step !== "welcome" && !isPinStep && (
              <Animated.View style={[styles.contentBox, { opacity: fadeAnim, transform: [{ translateY: slideAnim }] }]}>
                <Text style={styles.stepTitle}>{stepTitles[step]}</Text>
                {stepSubs[step] && <Text style={styles.stepSub}>{stepSubs[step]}</Text>}

                {step === "email" && (
                  <>
                    <TextInput
                      style={[styles.input, error && styles.inputError]}
                      value={email}
                      onChangeText={t => { setEmail(t); setError(""); }}
                      placeholder="your@email.com"
                      placeholderTextColor={C.text3}
                      keyboardType="email-address"
                      autoCapitalize="none"
                      autoComplete="email"
                      autoFocus
                      onSubmitEditing={handleEmailNext}
                      returnKeyType="next"
                    />
                    {!!error && <Text style={styles.errTxt}>{error}</Text>}
                    <Pressable style={styles.primaryBtn} onPress={handleEmailNext} disabled={loading}>
                      <Text style={styles.primaryBtnText}>{t("authContinue")}</Text>
                    </Pressable>
                    <Pressable style={styles.switchModeBtn} onPress={() => {
                      setMode(mode === "signin" ? "signup" : "signin");
                    }}>
                      <Text style={styles.switchModeTxt}>
                        {mode === "signin" ? `${t("authCreateAccount")} →` : `${t("authSignIn")} →`}
                      </Text>
                    </Pressable>
                  </>
                )}

                {step === "name" && (
                  <>
                    <TextInput
                      style={[styles.input, error && styles.inputError]}
                      value={name}
                      onChangeText={t => { setName(t); setError(""); }}
                      placeholder="Your full name"
                      placeholderTextColor={C.text3}
                      autoCapitalize="words"
                      autoComplete="name"
                      autoFocus
                      onSubmitEditing={handleNameNext}
                      returnKeyType="next"
                    />
                    {!!error && <Text style={styles.errTxt}>{error}</Text>}
                    <Pressable style={styles.primaryBtn} onPress={handleNameNext}>
                      <Text style={styles.primaryBtnText}>{t("authContinue")}</Text>
                    </Pressable>
                    <Pressable style={styles.backBtn} onPress={() => setStep("email")}>
                      <Text style={styles.backTxt}>← {t("authBack")}</Text>
                    </Pressable>
                  </>
                )}

                {step === "income" && (
                  <>
                    <View style={styles.incomeRow}>
                      <Text style={styles.incomePrefix}>₹</Text>
                      <TextInput
                        style={[styles.incomeInput]}
                        value={income}
                        onChangeText={setIncome}
                        placeholder="50,000"
                        placeholderTextColor={C.text3}
                        keyboardType="numeric"
                        autoFocus
                        onSubmitEditing={handleIncomeNext}
                        returnKeyType="next"
                      />
                      <Text style={styles.incomeSuffix}>/mo</Text>
                    </View>
                    <Text style={[styles.incomeNote, { color: C.text3 }]}>Optional — skip if you prefer</Text>
                    <Pressable style={styles.primaryBtn} onPress={handleIncomeNext}>
                      <Text style={styles.primaryBtnText}>{t("authContinue")}</Text>
                    </Pressable>
                    <Pressable style={styles.backBtn} onPress={() => setStep("name")}>
                      <Text style={styles.backTxt}>← {t("authBack")}</Text>
                    </Pressable>
                  </>
                )}

                {step === "savings" && (
                  <>
                    <View style={styles.savingsGrid}>
                      {[
                        { label: "10%", value: 10, desc: "Conservative" },
                        { label: "20%", value: 20, desc: "Recommended" },
                        { label: "30%", value: 30, desc: "Aggressive" },
                        { label: "50%", value: 50, desc: "FIRE mode" },
                      ].map(opt => (
                        <SavingsOption
                          key={opt.value}
                          label={opt.label}
                          value={opt.value}
                          desc={opt.desc}
                          selected={savings === opt.value}
                          onSelect={() => setSavings(opt.value)}
                        />
                      ))}
                    </View>
                    {income && (
                      <View style={styles.savingsCalc}>
                        <Text style={[styles.savingsCalcText, { color: C.text3 }]}>
                          That's{" "}
                          <Text style={{ color: C.accent, fontWeight: "700" }}>
                            ₹{Math.round(parseFloat(income || "0") * savings / 100).toLocaleString("en-IN")}
                          </Text>
                          {" "}saved per month
                        </Text>
                      </View>
                    )}
                    <Pressable style={styles.primaryBtn} onPress={handleSavingsNext}>
                      <Text style={styles.primaryBtnText}>{t("authContinue")}</Text>
                    </Pressable>
                    <Pressable style={styles.backBtn} onPress={() => setStep("income")}>
                      <Text style={styles.backTxt}>← {t("authBack")}</Text>
                    </Pressable>
                  </>
                )}
              </Animated.View>
            )}

            {/* PIN steps */}
            {isPinStep && (
              <Animated.View style={[styles.pinBox, { opacity: fadeAnim, transform: [{ translateY: slideAnim }] }]}>
                <Text style={styles.stepTitle}>{stepTitles[step]}</Text>
                {stepSubs[step] && <Text style={styles.stepSub}>{stepSubs[step]}</Text>}

                {loading ? (
                  <View style={styles.loadingWrap}>
                    <ActivityIndicator color={C.accent} size="large" />
                    <Text style={[styles.loadingText, { color: C.text3 }]}>{t("authSetupProfileSub")}…</Text>
                  </View>
                ) : (
                  <>
                    <PinDots filled={pin.length} shake={shake} />
                    {!!error && <Text style={styles.errTxtCenter}>{error}</Text>}
                    <NumPad onPress={handleDigit} onDelete={handleDelete} />
                    <Pressable
                      style={styles.backBtn}
                      onPress={() => {
                        setPin(""); setError("");
                        if (step === "pin-enter") setStep("email");
                        else if (step === "pin-confirm") { setPinFirst(""); setStep("pin-set"); }
                        else setStep("savings");
                      }}
                    >
                      <Text style={[styles.backTxt, { textAlign: "center" }]}>← {t("authBack")}</Text>
                    </Pressable>
                  </>
                )}
              </Animated.View>
            )}
          </ScrollView>
        </KeyboardAvoidingView>
      </SafeAreaView>
    </LinearGradient>
  );
}

const styles = StyleSheet.create({
  grad: { flex: 1 },
  safe: { flex: 1 },
  scroll: { flexGrow: 1, paddingHorizontal: 28, paddingBottom: 40 },

  // Background glows
  glow1: {
    position: "absolute",
    top: -100, left: -80,
    width: 320, height: 320,
    borderRadius: 160,
    backgroundColor: "rgba(125,212,160,0.04)",
  },
  glow2: {
    position: "absolute",
    bottom: -60, right: -100,
    width: 280, height: 280,
    borderRadius: 140,
    backgroundColor: "rgba(125,212,160,0.03)",
  },

  // Logo
  logoArea: { alignItems: "center", marginTop: SH * 0.06, marginBottom: 36 },
  logoRing: {
    width: 72, height: 72, borderRadius: 36,
    borderWidth: 1.5, borderColor: "rgba(125,212,160,0.4)",
    backgroundColor: "rgba(125,212,160,0.08)",
    alignItems: "center", justifyContent: "center",
    marginBottom: 14,
    shadowColor: "#7DD4A0",
    shadowOpacity: 0.3,
    shadowRadius: 20,
    shadowOffset: { width: 0, height: 0 },
  },
  logoSymbol: { fontSize: 30, color: C.accent, fontWeight: "700" },
  logoName: {
    fontSize: 28, fontWeight: "700", color: C.text1,
    letterSpacing: -0.5, marginBottom: 16,
  },
  tagline: {
    fontSize: 22, fontWeight: "300", color: C.text2,
    textAlign: "center", lineHeight: 32, letterSpacing: -0.3,
    marginTop: 8,
  },

  // Content areas
  contentBox: { gap: 12 },
  pinBox: { alignItems: "center", gap: 16 },

  // Typography
  stepTitle: {
    fontSize: 24, fontWeight: "700", color: C.text1,
    letterSpacing: -0.5, marginBottom: 4,
  },
  stepSub: { fontSize: 15, color: C.text3, lineHeight: 22, marginBottom: 8 },

  // Input
  input: {
    height: 56, borderRadius: 16, borderWidth: 1,
    borderColor: C.border,
    backgroundColor: C.surface,
    paddingHorizontal: 18, fontSize: 16,
    color: C.text1,
  },
  inputError: { borderColor: C.negative },
  errTxt: { fontSize: 13, color: C.negative, marginTop: -4 },
  errTxtCenter: { fontSize: 13, color: C.negative, textAlign: "center" },

  // Income input
  incomeRow: {
    flexDirection: "row", alignItems: "center",
    backgroundColor: C.surface, borderRadius: 16,
    borderWidth: 1, borderColor: C.border,
    paddingHorizontal: 18, height: 56, marginBottom: 4,
  },
  incomePrefix: { fontSize: 22, color: C.accent, fontWeight: "600", marginRight: 4 },
  incomeInput: { flex: 1, fontSize: 22, color: C.text1, fontWeight: "300" },
  incomeSuffix: { fontSize: 15, color: C.text3, marginLeft: 4 },
  incomeNote: { fontSize: 12, marginTop: 2, marginBottom: 4 },

  // Savings options
  savingsGrid: { flexDirection: "row", flexWrap: "wrap", gap: 10, marginBottom: 8 },
  savingsOpt: {
    width: "47%", borderRadius: 14, borderWidth: 1.5,
    padding: 14, alignItems: "center",
  },
  savingsOptLabel: { fontSize: 22, fontWeight: "700" },
  savingsOptDesc: { fontSize: 12, marginTop: 2 },
  savingsCalc: {
    borderRadius: 12, padding: 12,
    backgroundColor: C.accentDim,
    alignItems: "center",
  },
  savingsCalcText: { fontSize: 14 },

  // Buttons
  primaryBtn: {
    height: 56, borderRadius: 16,
    backgroundColor: C.accent,
    alignItems: "center", justifyContent: "center",
    marginTop: 4,
  },
  primaryBtnText: { fontSize: 16, fontWeight: "700", color: "#0F1410" },
  secondaryBtn: {
    height: 56, borderRadius: 16,
    backgroundColor: C.surface2,
    borderWidth: 1, borderColor: C.border,
    alignItems: "center", justifyContent: "center",
  },
  secondaryBtnText: { fontSize: 16, fontWeight: "600", color: C.text1 },
  switchModeBtn: { alignItems: "center", paddingVertical: 8 },
  switchModeTxt: { fontSize: 13, color: C.text3 },
  backBtn: { paddingVertical: 8 },
  backTxt: { fontSize: 14, color: C.text3 },
  disclaimerText: { fontSize: 12, color: C.text3, textAlign: "center", marginTop: 8, lineHeight: 18 },

  // PIN
  dotsRow: { flexDirection: "row", gap: 20, marginVertical: 8, marginTop: 20 },
  dot: { width: 20, height: 20, borderRadius: 10, borderWidth: 2 },
  pad: { flexDirection: "row", flexWrap: "wrap", width: SW - 80, marginTop: 16 },
  padCell: { width: "33.33%", aspectRatio: 1.3, padding: 6 },
  padBtn: {
    flex: 1, borderRadius: 16, borderWidth: 1,
    alignItems: "center", justifyContent: "center",
  },
  padKey: { fontSize: 24, fontWeight: "500" },

  // Loading
  loadingWrap: { alignItems: "center", paddingVertical: 40, gap: 16 },
  loadingText: { fontSize: 14 },
});
