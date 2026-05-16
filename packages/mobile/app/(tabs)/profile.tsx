import {
  View,
  Text,
  StyleSheet,
  ScrollView,
  Pressable,
  Switch,
  TextInput,
  ActivityIndicator,
  Clipboard,
  Platform,
} from "react-native";
import { SafeAreaView } from "react-native-safe-area-context";
import {
  Bell,
  Moon,
  ShieldCheck,
  SignOut,
  CaretRight,
  User,
  CurrencyInr,
  Globe,
  Sun,
  Lock,
  Fingerprint,
  Trash,
  Download,
  Warning,
  FileText,
  ChatCircle,
  CheckCircle,
} from "phosphor-react-native";
import { useState, useEffect } from "react";
import { useRouter } from "expo-router";
import { useQuery, useQueryClient } from "@tanstack/react-query";
import { useTheme, useThemeColors } from "../../lib/theme";
import { useI18n, LANGUAGES, type Lang } from "../../lib/i18n";
import { authClient } from "../../lib/auth";
import { api } from "../../lib/api";
import AsyncStorage from "@react-native-async-storage/async-storage";
import { pinStorage } from "../../lib/pin";
import { storage } from "../../lib/storage";

/** Wipe every penny_* key from AsyncStorage — used by signOut, clearData, deleteAccount */
async function clearAllLocalData() {
  const ALL_KEYS = [
    "penny_pin",
    "penny_biometric",
    "penny_notifications",
    "penny_lang",
    "penny_theme",
    "penny_session_token",
    "penny_ai_chat_cache",
    "penny_onboarding_done",
  ];
  await Promise.all(ALL_KEYS.map((k) => storage.remove(k)));
}
import { useToast } from "../../lib/useToast";
import { ConfirmModal } from "../../components/ConfirmModal";
import { BottomSheet } from "../../components/BottomSheet";
import { Toast } from "../../components/Toast";

// ─── SettingRow ────────────────────────────────────────────────────────────
function SettingRow({
  icon: Icon,
  label,
  value,
  onPress,
  toggle,
  toggleValue,
  onToggle,
  destructive,
  isLast,
  c,
  loading,
}: {
  icon: React.ComponentType<any>;
  label: string;
  value?: string;
  onPress?: () => void;
  toggle?: boolean;
  toggleValue?: boolean;
  onToggle?: (v: boolean) => void;
  destructive?: boolean;
  isLast?: boolean;
  c: ReturnType<typeof useThemeColors>;
  loading?: boolean;
}) {
  return (
    <Pressable
      style={({ pressed }) => [
        styles.settingRow,
        { borderBottomColor: c.borderLight },
        isLast && styles.settingRowLast,
        pressed && !toggle && { backgroundColor: c.surface2 },
      ]}
      onPress={toggle ? undefined : onPress}
      disabled={loading}
    >
      <View
        style={[
          styles.settingIcon,
          { backgroundColor: c.surface2 },
          destructive && { backgroundColor: "rgba(240,112,112,0.10)" },
        ]}
      >
        {loading ? (
          <ActivityIndicator size="small" color={c.accent} />
        ) : (
          <Icon size={18} color={destructive ? c.negative : c.text2} weight="regular" />
        )}
      </View>
      <Text
        style={[
          styles.settingLabel,
          { color: c.text1 },
          destructive && { color: c.negative },
        ]}
      >
        {label}
      </Text>
      <View style={{ flex: 1 }} />
      {toggle ? (
        <Switch
          value={toggleValue}
          onValueChange={onToggle}
          trackColor={{ false: c.surface3, true: "rgba(125,212,160,0.4)" }}
          thumbColor={toggleValue ? c.accent : c.text3}
        />
      ) : value ? (
        <Text style={[styles.settingValue, { color: c.text3 }]}>{value}</Text>
      ) : (
        !destructive && <CaretRight size={16} color={c.text3} />
      )}
    </Pressable>
  );
}

// ─── Main Screen ───────────────────────────────────────────────────────────
export default function ProfileScreen() {
  const c = useThemeColors();
  const { scheme, toggle: toggleTheme } = useTheme();
  const { lang, setLang, t } = useI18n();
  const router = useRouter();
  const queryClient = useQueryClient();
  const { toast, showToast } = useToast();

  // ── session ──
  const { data: session, refetch: refetchSession } = authClient.useSession();
  const user = session?.user;

  // ── UI states ──
  const [notifications, setNotifications] = useState(true);
  const [biometric, setBiometric] = useState(false);

  // modals
  const [editModal, setEditModal] = useState(false);
  const [pinModal, setPinModal] = useState(false);
  const [langModal, setLangModal] = useState(false);
  const [confirmModal, setConfirmModal] = useState<null | {
    title: string; message: string; onConfirm: () => void; destructive?: boolean;
  }>(null);

  // loading states
  const [savingName, setSavingName] = useState(false);
  const [savingPIN, setSavingPIN] = useState(false);
  const [signingOut, setSigningOut] = useState(false);
  const [clearingData, setClearingData] = useState(false);
  const [exportingData, setExportingData] = useState(false);

  // edit name
  const [editName, setEditName] = useState("");

  // PIN
  const [currentPIN, setCurrentPIN] = useState("");
  const [newPIN, setNewPIN] = useState("");
  const [confirmPIN, setConfirmPIN] = useState("");
  const [pinError, setPinError] = useState("");
  const [hasExistingPIN, setHasExistingPIN] = useState(false);

  // ── Load persisted states ──
  useEffect(() => {
    pinStorage.getBiometric().then(setBiometric);
    pinStorage.has().then(setHasExistingPIN);
    storage.get("penny_notifications").then((v) => {
      if (v !== null) setNotifications(v === "true");
    });
  }, []);

  // ── Data queries ──
  const { data: subsData } = useQuery({
    queryKey: ["subscriptions"],
    queryFn: async () => (await api.subscriptions.$get()).json(),
    enabled: !!session,
  });
  const { data: goalsData } = useQuery({
    queryKey: ["goals"],
    queryFn: async () => (await api.goals.$get()).json(),
    enabled: !!session,
  });
  const { data: insightData } = useQuery({
    queryKey: ["insights"],
    queryFn: async () => (await api.insights.$get()).json(),
    enabled: !!session,
  });
  const { data: txData } = useQuery({
    queryKey: ["transactions"],
    queryFn: async () => (await api.transactions.$get()).json(),
    enabled: !!session,
  });

  const activeSubs = ((subsData as any)?.subscriptions ?? []).filter((s: any) => s.isActive).length;
  const goalsCount = ((goalsData as any)?.goals ?? []).length;
  const totalSpent = (insightData as any)?.summary?.totalSpent ?? 0;
  const isDark = scheme === "dark";
  const initial = (user?.name ?? user?.email ?? "P").charAt(0).toUpperCase();
  const langLabel = LANGUAGES.find((l) => l.code === lang)?.native ?? "English";

  // ── Handlers ──

  function askConfirm(title: string, message: string, onConfirm: () => void, destructive = true) {
    setConfirmModal({ title, message, onConfirm, destructive });
  }

  async function handleSignOut() {
    askConfirm(t("signOutTitle"), t("signOutMsg"), async () => {
      setConfirmModal(null);
      setSigningOut(true);
      try {
        // Sign out server session first, then clear all local data
        await authClient.signOut();
        await clearAllLocalData();
        queryClient.clear();
        router.replace("/auth");
      } finally {
        setSigningOut(false);
      }
    });
  }

  async function handleSaveName() {
    if (!editName.trim()) return;
    setSavingName(true);
    try {
      await authClient.updateUser({ name: editName.trim() });
      await refetchSession();
      setEditModal(false);
      showToast("Profile updated ✓");
    } catch (e: any) {
      showToast(e.message || "Failed to update name", 3000);
    } finally {
      setSavingName(false);
    }
  }

  async function handleToggleNotifications(v: boolean) {
    setNotifications(v);
    await storage.set("penny_notifications", v ? "true" : "false");
    showToast(v ? "Notifications enabled" : "Notifications disabled");
  }

  async function handleToggleBiometric(v: boolean) {
    setBiometric(v);
    await pinStorage.setBiometric(v);
    showToast(v ? t("biometricOn") : t("biometricOff"));
  }

  async function handleSavePIN() {
    setPinError("");
    if (newPIN.length < 4 || newPIN.length > 8) {
      setPinError("PIN must be 4-8 digits.");
      return;
    }
    if (newPIN !== confirmPIN) {
      setPinError("PINs don't match.");
      return;
    }
    if (hasExistingPIN) {
      const ok = await pinStorage.verify(currentPIN);
      if (!ok) { setPinError("Current PIN is incorrect."); return; }
    }
    setSavingPIN(true);
    try {
      await pinStorage.set(newPIN);
      setHasExistingPIN(true);
      setPinModal(false);
      setCurrentPIN(""); setNewPIN(""); setConfirmPIN("");
      showToast(hasExistingPIN ? t("pinUpdated") : t("pinSet"));
    } finally {
      setSavingPIN(false);
    }
  }

  async function handleExportData() {
    setExportingData(true);
    try {
      const payload = {
        user: { name: user?.name, email: user?.email },
        transactions: (txData as any)?.transactions ?? [],
        subscriptions: (subsData as any)?.subscriptions ?? [],
        goals: (goalsData as any)?.goals ?? [],
        exportedAt: new Date().toISOString(),
      };
      const jsonStr = JSON.stringify(payload, null, 2);
      if (typeof Clipboard !== "undefined") {
        Clipboard.setString(jsonStr);
      }
      showToast(t("exportedData"));
    } finally {
      setExportingData(false);
    }
  }

  async function handleClearData() {
    askConfirm(t("clearDataTitle"), t("clearDataMsg"), async () => {
      setConfirmModal(null);
      setClearingData(true);
      try {
        await authClient.signOut();
        await clearAllLocalData();
        queryClient.clear();
        router.replace("/auth");
      } finally {
        setClearingData(false);
      }
    });
  }

  async function handleDeleteAccount() {
    askConfirm(t("deleteAccountTitle"), t("deleteAccountMsg"), async () => {
      setConfirmModal(null);
      await authClient.signOut();
      await clearAllLocalData();
      queryClient.clear();
      router.replace("/auth");
    });
  }

  async function handleLangSelect(l: Lang) {
    await setLang(l);
    setLangModal(false);
    showToast("Language updated");
  }

  return (
    <SafeAreaView style={[styles.safe, { backgroundColor: c.bg }]} edges={["top", "left", "right"]}>
      <ScrollView showsVerticalScrollIndicator={false} contentContainerStyle={styles.content}>
        <Text style={[styles.title, { color: c.text1 }]}>{t("profile")}</Text>

        {/* ── Avatar card ── */}
        <View style={[styles.avatarCard, { backgroundColor: c.surface, borderColor: c.border }]}>
          <View style={[styles.avatar, { backgroundColor: c.accentDim, borderColor: c.accent }]}>
            <Text style={[styles.avatarText, { color: c.accent }]}>{initial}</Text>
          </View>
          <View style={{ flex: 1, minWidth: 0 }}>
            <Text style={[styles.userName, { color: c.text1 }]} numberOfLines={1}>
              {user?.name || "Penny User"}
            </Text>
            <Text style={[styles.userEmail, { color: c.text3 }]} numberOfLines={1}>
              {user?.email || ""}
            </Text>
          </View>
          <Pressable
            style={[styles.scorePill, { backgroundColor: c.accentDim }]}
            onPress={() => {
              setEditName(user?.name ?? "");
              setEditModal(true);
            }}
          >
            <Text style={[styles.scorePillText, { color: c.accent }]}>Edit ✎</Text>
          </Pressable>
        </View>

        {/* ── Stats ── */}
        <View style={[styles.statsRow, { backgroundColor: c.surface, borderColor: c.border }]}>
          <View style={styles.statBox}>
            <Text style={[styles.statNum, { color: c.text1 }]} numberOfLines={1} adjustsFontSizeToFit>
              ₹{Math.round(totalSpent).toLocaleString("en-IN")}
            </Text>
            <Text style={[styles.statLabel, { color: c.text3 }]}>{t("thisMonth")}</Text>
          </View>
          <View style={[styles.statDivider, { backgroundColor: c.borderLight }]} />
          <View style={styles.statBox}>
            <Text style={[styles.statNum, { color: c.text1 }]}>{activeSubs}</Text>
            <Text style={[styles.statLabel, { color: c.text3 }]}>{t("activeSubs")}</Text>
          </View>
          <View style={[styles.statDivider, { backgroundColor: c.borderLight }]} />
          <View style={styles.statBox}>
            <Text style={[styles.statNum, { color: c.text1 }]}>{goalsCount}</Text>
            <Text style={[styles.statLabel, { color: c.text3 }]}>{t("goals")}</Text>
          </View>
        </View>

        {/* ── ACCOUNT ── */}
        <Text style={[styles.sectionLabel, { color: c.text3 }]}>{t("account")}</Text>
        <View style={[styles.group, { backgroundColor: c.surface, borderColor: c.border }]}>
          <SettingRow
            icon={User}
            label={t("editProfile")}
            onPress={() => { setEditName(user?.name ?? ""); setEditModal(true); }}
            c={c}
          />
          <SettingRow
            icon={CurrencyInr}
            label={t("currency")}
            value="INR (₹)"
            onPress={() => showToast("More currencies coming soon!")}
            c={c}
          />
          <SettingRow
            icon={Globe}
            label={t("language")}
            value={langLabel}
            onPress={() => setLangModal(true)}
            isLast
            c={c}
          />
        </View>

        {/* ── PREFERENCES ── */}
        <Text style={[styles.sectionLabel, { color: c.text3 }]}>{t("preferences")}</Text>
        <View style={[styles.group, { backgroundColor: c.surface, borderColor: c.border }]}>
          <SettingRow
            icon={Bell}
            label={t("notifications")}
            toggle
            toggleValue={notifications}
            onToggle={handleToggleNotifications}
            c={c}
          />
          <SettingRow
            icon={isDark ? Moon : Sun}
            label={t("darkMode")}
            toggle
            toggleValue={isDark}
            onToggle={toggleTheme}
            isLast
            c={c}
          />
        </View>

        {/* ── SECURITY ── */}
        <Text style={[styles.sectionLabel, { color: c.text3 }]}>{t("security")}</Text>
        <View style={[styles.group, { backgroundColor: c.surface, borderColor: c.border }]}>
          <SettingRow
            icon={Lock}
            label={t("changePIN")}
            value={hasExistingPIN ? "••••" : "Not set"}
            onPress={() => {
              setCurrentPIN(""); setNewPIN(""); setConfirmPIN(""); setPinError("");
              setPinModal(true);
            }}
            c={c}
          />
          <SettingRow
            icon={Fingerprint}
            label={t("biometric")}
            toggle
            toggleValue={biometric}
            onToggle={handleToggleBiometric}
            c={c}
          />
          <SettingRow
            icon={Download}
            label={t("exportData")}
            onPress={handleExportData}
            loading={exportingData}
            c={c}
          />
          <SettingRow
            icon={Trash}
            label={t("clearData")}
            onPress={handleClearData}
            loading={clearingData}
            destructive
            c={c}
          />
          <SettingRow
            icon={Warning}
            label={t("deleteAccount")}
            onPress={handleDeleteAccount}
            destructive
            isLast
            c={c}
          />
        </View>

        {/* ── SUPPORT ── */}
        <Text style={[styles.sectionLabel, { color: c.text3 }]}>{t("support")}</Text>
        <View style={[styles.group, { backgroundColor: c.surface, borderColor: c.border }]}>
          <SettingRow
            icon={ShieldCheck}
            label={t("privacyPolicy")}
            onPress={() => router.push("/privacy")}
            c={c}
          />
          <SettingRow
            icon={FileText}
            label={t("termsOfService")}
            onPress={() => router.push("/terms")}
            c={c}
          />
          <SettingRow
            icon={ChatCircle}
            label={t("contactSupport")}
            onPress={() => router.push("/contact")}
            isLast
            c={c}
          />
        </View>

        {/* ── Sign out ── */}
        <View style={[styles.group, { marginTop: 4, backgroundColor: c.surface, borderColor: c.border }]}>
          <SettingRow
            icon={SignOut}
            label={t("signOut")}
            destructive
            isLast
            loading={signingOut}
            onPress={handleSignOut}
            c={c}
          />
        </View>

        <Text style={[styles.version, { color: c.text3 }]}>{t("version")}</Text>
      </ScrollView>

      {/* ── Toast ── */}
      <Toast visible={toast.visible} message={toast.message} />

      {/* ── Confirm Modal ── */}
      {confirmModal && (
        <ConfirmModal
          visible
          title={confirmModal.title}
          message={confirmModal.message}
          destructive={confirmModal.destructive}
          onConfirm={confirmModal.onConfirm}
          onCancel={() => setConfirmModal(null)}
        />
      )}

      {/* ── Edit Profile Sheet ── */}
      <BottomSheet visible={editModal} onClose={() => setEditModal(false)}>
        <Text style={[styles.sheetTitle, { color: c.text1 }]}>{t("editProfileTitle")}</Text>
        <TextInput
          style={[styles.input, { backgroundColor: c.surface2, borderColor: c.border, color: c.text1 }]}
          value={editName}
          onChangeText={setEditName}
          placeholder={t("yourName")}
          placeholderTextColor={c.text3}
          autoCapitalize="words"
          autoFocus
        />
        <Pressable
          style={[styles.submitBtn, { backgroundColor: c.accent }, (!editName.trim() || savingName) && { opacity: 0.4 }]}
          onPress={handleSaveName}
          disabled={!editName.trim() || savingName}
        >
          {savingName ? (
            <ActivityIndicator color="#0F1410" />
          ) : (
            <Text style={styles.submitText}>{t("saveChanges")}</Text>
          )}
        </Pressable>
      </BottomSheet>

      {/* ── Language Sheet ── */}
      <BottomSheet visible={langModal} onClose={() => setLangModal(false)}>
        <Text style={[styles.sheetTitle, { color: c.text1 }]}>{t("language")}</Text>
        <View style={{ gap: 8 }}>
          {LANGUAGES.map((l) => {
            const selected = lang === l.code;
            return (
              <Pressable
                key={l.code}
                style={[
                  styles.langOption,
                  { backgroundColor: selected ? c.accentDim : c.surface2, borderColor: selected ? c.accent : c.border },
                ]}
                onPress={() => handleLangSelect(l.code)}
              >
                <Text style={[styles.langNative, { color: selected ? c.accent : c.text1 }]}>{l.native}</Text>
                <Text style={[styles.langLabel, { color: selected ? c.accent : c.text3 }]}>{l.label}</Text>
                {selected && <CheckCircle size={20} color={c.accent} weight="fill" style={{ marginLeft: "auto" }} />}
              </Pressable>
            );
          })}
        </View>
      </BottomSheet>

      {/* ── PIN Sheet ── */}
      <BottomSheet visible={pinModal} onClose={() => setPinModal(false)}>
        <Text style={[styles.sheetTitle, { color: c.text1 }]}>
          {hasExistingPIN ? t("changePIN") : t("setPIN")}
        </Text>
        {pinError ? (
          <View style={[styles.errorBanner, { backgroundColor: "rgba(240,112,112,0.12)", borderColor: "rgba(240,112,112,0.3)" }]}>
            <Text style={{ color: c.negative, fontSize: 13 }}>{pinError}</Text>
          </View>
        ) : null}
        {hasExistingPIN && (
          <TextInput
            style={[styles.input, { backgroundColor: c.surface2, borderColor: c.border, color: c.text1 }]}
            value={currentPIN}
            onChangeText={setCurrentPIN}
            placeholder={t("enterCurrentPIN")}
            placeholderTextColor={c.text3}
            keyboardType="number-pad"
            secureTextEntry
            maxLength={8}
          />
        )}
        <TextInput
          style={[styles.input, { backgroundColor: c.surface2, borderColor: c.border, color: c.text1 }]}
          value={newPIN}
          onChangeText={setNewPIN}
          placeholder={t("enterNewPIN")}
          placeholderTextColor={c.text3}
          keyboardType="number-pad"
          secureTextEntry
          maxLength={8}
          autoFocus={!hasExistingPIN}
        />
        <TextInput
          style={[styles.input, { backgroundColor: c.surface2, borderColor: c.border, color: c.text1 }]}
          value={confirmPIN}
          onChangeText={setConfirmPIN}
          placeholder={t("confirmNewPIN")}
          placeholderTextColor={c.text3}
          keyboardType="number-pad"
          secureTextEntry
          maxLength={8}
        />
        <Pressable
          style={[styles.submitBtn, { backgroundColor: c.accent }, savingPIN && { opacity: 0.5 }]}
          onPress={handleSavePIN}
          disabled={savingPIN}
        >
          {savingPIN ? (
            <ActivityIndicator color="#0F1410" />
          ) : (
            <Text style={styles.submitText}>
              {hasExistingPIN ? t("updatePIN") : t("setPIN")}
            </Text>
          )}
        </Pressable>
      </BottomSheet>
    </SafeAreaView>
  );
}

// ─── Styles ────────────────────────────────────────────────────────────────
const styles = StyleSheet.create({
  safe: { flex: 1 },
  content: { paddingHorizontal: 16, paddingBottom: 40 },
  title: { fontSize: 22, fontWeight: "700", letterSpacing: -0.5, paddingTop: 16, marginBottom: 16 },

  avatarCard: {
    flexDirection: "row",
    alignItems: "center",
    gap: 14,
    borderRadius: 16,
    padding: 16,
    marginBottom: 12,
    borderWidth: 1,
  },
  avatar: {
    width: 54,
    height: 54,
    borderRadius: 27,
    borderWidth: 2,
    alignItems: "center",
    justifyContent: "center",
    flexShrink: 0,
    shadowColor: "#5EFF8B",
    shadowOpacity: 0.3,
    shadowRadius: 8,
    shadowOffset: { width: 0, height: 2 },
    elevation: 5,
  },
  avatarText: { fontSize: 22, fontWeight: "600" },
  userName: { fontSize: 16, fontWeight: "600" },
  userEmail: { fontSize: 12, marginTop: 2 },
  scorePill: { paddingHorizontal: 10, paddingVertical: 5, borderRadius: 99, flexShrink: 0 },
  scorePillText: { fontSize: 11, fontWeight: "600" },

  statsRow: {
    flexDirection: "row",
    alignItems: "center",
    borderRadius: 16,
    padding: 16,
    marginBottom: 20,
    borderWidth: 1,
  },
  statBox: { flex: 1, alignItems: "center", minWidth: 0 },
  statNum: { fontSize: 15, fontWeight: "700", textAlign: "center" },
  statLabel: { fontSize: 10, marginTop: 3, textAlign: "center" },
  statDivider: { width: 1, height: 32 },

  sectionLabel: { fontSize: 11, fontWeight: "600", letterSpacing: 1, marginBottom: 8 },
  group: { borderRadius: 16, borderWidth: 1, overflow: "hidden", marginBottom: 14 },

  settingRow: {
    flexDirection: "row",
    alignItems: "center",
    gap: 12,
    padding: 14,
    borderBottomWidth: 1,
  },
  settingRowLast: { borderBottomWidth: 0 },
  settingIcon: {
    width: 34,
    height: 34,
    borderRadius: 10,
    alignItems: "center",
    justifyContent: "center",
  },
  settingLabel: { fontSize: 14 },
  settingValue: { fontSize: 13 },
  version: { fontSize: 11, textAlign: "center", marginTop: 4 },

  // sheets
  sheetTitle: { fontSize: 18, fontWeight: "700", marginBottom: 16 },
  input: {
    height: 48,
    borderRadius: 12,
    borderWidth: 1,
    paddingHorizontal: 14,
    fontSize: 15,
    marginBottom: 10,
  },
  submitBtn: {
    height: 48,
    borderRadius: 14,
    alignItems: "center",
    justifyContent: "center",
    marginTop: 4,
  },
  submitText: { fontSize: 15, fontWeight: "700", color: "#0F1410" },

  // language
  langOption: {
    flexDirection: "row",
    alignItems: "center",
    gap: 12,
    paddingHorizontal: 16,
    paddingVertical: 14,
    borderRadius: 14,
    borderWidth: 1,
  },
  langNative: { fontSize: 15, fontWeight: "600" },
  langLabel: { fontSize: 13 },

  // error banner
  errorBanner: {
    borderRadius: 10,
    borderWidth: 1,
    padding: 10,
    marginBottom: 10,
  },
});
