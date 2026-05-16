import {
  View,
  Text,
  StyleSheet,
  ScrollView,
  Pressable,
  ActivityIndicator,
  Switch,
  Modal,
  TextInput,
  KeyboardAvoidingView,
  Platform,
} from "react-native";
import { SafeAreaView } from "react-native-safe-area-context";
import { useQuery, useMutation, useQueryClient } from "@tanstack/react-query";
import { Trash, ArrowsClockwise, Plus } from "phosphor-react-native";
import { useState } from "react";
import { api } from "../../lib/api";
import { useThemeColors } from "../../lib/theme";
import { authClient } from "../../lib/auth";
import { ConfirmModal } from "../../components/ConfirmModal";
import { useToast } from "../../lib/useToast";
import { useI18n } from "../../lib/i18n";

const SUB_ICONS = ["📱", "🎬", "🎵", "▶️", "📺", "✦", "📦", "💻", "🎮", "📰", "☁️", "🛡️"];

export default function SubscriptionsScreen() {
  const c = useThemeColors();
  const queryClient = useQueryClient();
  const { t } = useI18n();
  const { data: session } = authClient.useSession();
  const { toast, showToast } = useToast();
  const [showModal, setShowModal] = useState(false);
  const [pendingDelete, setPendingDelete] = useState<{ id: string; name: string } | null>(null);
  const [form, setForm] = useState({
    name: "",
    icon: "📱",
    amount: "",
    renewalDate: "",
  });

  const { data, isLoading, error } = useQuery({
    queryKey: ["subscriptions"],
    queryFn: async () => {
      const res = await api.subscriptions.$get();
      if (!res.ok) throw new Error("Failed to load subscriptions");
      return res.json();
    },
    enabled: !!session,
  });

  const addMutation = useMutation({
    mutationFn: async (sub: any) => {
      const res = await api.subscriptions.$post({ json: sub });
      if (!res.ok) {
        const body = await res.json().catch(() => ({}));
        throw new Error((body as any)?.message || "Failed to add subscription");
      }
      return res.json();
    },
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ["subscriptions"] });
      setShowModal(false);
      setForm({ name: "", icon: "📱", amount: "", renewalDate: "" });
      showToast(t("subscriptionAdded"));
    },
    onError: (e: Error) => showToast(e.message),
  });

  const toggleMutation = useMutation({
    mutationFn: async ({ id, isActive }: { id: string; isActive: boolean }) => {
      const res = await (api.subscriptions[":id"] as any).$patch({
        param: { id },
        json: { isActive },
      });
      if (!res.ok) throw new Error("Failed to update subscription");
      return res.json();
    },
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ["subscriptions"] });
    },
    onError: (e: Error) => showToast(e.message),
  });

  const deleteMutation = useMutation({
    mutationFn: async (id: string) => {
      const res = await (api.subscriptions[":id"] as any).$delete({ param: { id } });
      if (!res.ok) throw new Error("Failed to delete subscription");
      return res.json();
    },
    onMutate: async (id: string) => {
      await queryClient.cancelQueries({ queryKey: ["subscriptions"] });
      const previous = queryClient.getQueryData(["subscriptions"]);
      queryClient.setQueryData(["subscriptions"], (old: any) => {
        if (!old?.subscriptions) return old;
        return { ...old, subscriptions: old.subscriptions.filter((s: any) => s.id !== id) };
      });
      return { previous };
    },
    onSuccess: () => {
      showToast(t("subscriptionRemoved"));
    },
    onError: (e: Error, _id, ctx: any) => {
      if (ctx?.previous) queryClient.setQueryData(["subscriptions"], ctx.previous);
      showToast(e.message);
    },
    onSettled: () => {
      queryClient.invalidateQueries({ queryKey: ["subscriptions"] });
    },
  });

  const subs: any[] = (data as any)?.subscriptions ?? [];
  const activeSubs = subs.filter((s) => s.isActive);
  const monthlyTotal = activeSubs.reduce((a, s) => a + Number(s.amount), 0);
  const annualTotal = monthlyTotal * 12;

  const canSubmit = form.name.trim() && form.amount.trim() && form.renewalDate.trim();

  return (
    <SafeAreaView style={[styles.safe, { backgroundColor: c.bg }]} edges={["top", "left", "right"]}>
      <ScrollView showsVerticalScrollIndicator={false} contentContainerStyle={styles.content}>
        {/* Header */}
        <View style={styles.header}>
          <View style={{ flex: 1, minWidth: 0, marginRight: 12 }}>
            <Text style={[styles.title, { color: c.text1 }]}>{t("subscriptionsTitle")}</Text>
            <Text style={[styles.subtitle, { color: c.text3 }]}>{activeSubs.length} {t("active").toLowerCase()}</Text>
          </View>
          <Pressable
            style={[styles.addBtn, { backgroundColor: c.accent }]}
            onPress={() => setShowModal(true)}
          >
            <Plus size={18} color="#0F1410" weight="bold" />
          </Pressable>
        </View>

        {/* Summary card */}
        {subs.length > 0 && (
          <View style={[styles.summaryCard, { backgroundColor: c.surface, borderColor: c.border }]}>
            <View style={styles.summaryRow}>
              <View style={styles.summaryItem}>
                <Text style={[styles.summaryLabel, { color: c.text3 }]}>{t("monthly")}</Text>
                <Text style={[styles.summaryAmt, { color: c.text1 }]}>
                  ₹{monthlyTotal.toLocaleString("en-IN")}
                </Text>
              </View>
              <View style={[styles.summaryDivider, { backgroundColor: c.borderLight }]} />
              <View style={styles.summaryItem}>
                <Text style={[styles.summaryLabel, { color: c.text3 }]}>{t("annual")}</Text>
                <Text style={[styles.summaryAmt, { color: c.text1 }]}>
                  ₹{annualTotal.toLocaleString("en-IN")}
                </Text>
              </View>
              <View style={[styles.summaryDivider, { backgroundColor: c.borderLight }]} />
              <View style={styles.summaryItem}>
                <Text style={[styles.summaryLabel, { color: c.text3 }]}>{t("active")}</Text>
                <Text style={[styles.summaryAmt, { color: c.text1 }]}>{activeSubs.length}</Text>
              </View>
            </View>
          </View>
        )}

        {/* Subscriptions list */}
        <Text style={[styles.sectionLabel, { color: c.text3 }]}>{t("subscriptionsLabel")}</Text>

        {isLoading ? (
          <ActivityIndicator color={c.accent} style={{ marginTop: 40 }} />
        ) : error ? (
          <View style={styles.errorState}>
            <Text style={[styles.errorText, { color: c.negative }]}>
              Could not load subscriptions. Check your connection.
            </Text>
          </View>
        ) : subs.length === 0 ? (
          <View style={styles.emptyState}>
            <Text style={{ fontSize: 48, marginBottom: 12 }}>📦</Text>
            <Text style={[styles.emptyTitle, { color: c.text1 }]}>{t("noSubscriptionsYet")}</Text>
            <Text style={[styles.emptyText, { color: c.text3 }]}>{t("trackSubscriptionsText")}</Text>
            <Pressable
              style={[styles.emptyBtn, { backgroundColor: c.accent }]}
              onPress={() => setShowModal(true)}
            >
              <Text style={styles.emptyBtnText}>{t("addSubscription")}</Text>
            </Pressable>
          </View>
        ) : (
          subs.map((sub: any) => (
            <View
              key={sub.id}
              style={[
                styles.subCard,
                { backgroundColor: c.surface, borderColor: c.border },
                !sub.isActive && { opacity: 0.5 },
              ]}
            >
              {/* Icon */}
              <View style={[styles.subIcon, { backgroundColor: c.surface2 }]}>
                <Text style={styles.subIconText}>{sub.icon}</Text>
              </View>

              {/* Name + renewal */}
              <View style={styles.subInfo}>
                <Text
                  style={[styles.subName, { color: c.text1 }]}
                  numberOfLines={1}
                  ellipsizeMode="tail"
                >
                  {sub.name}
                </Text>
                <View style={styles.subMeta}>
                  <ArrowsClockwise size={11} color={c.text3} />
                  <Text style={[styles.subMetaText, { color: c.text3 }]}>{sub.renewalDate}</Text>
                </View>
              </View>

              {/* Amount */}
              <Text style={[styles.subAmt, { color: c.text2 }]}>
                ₹{Number(sub.amount).toLocaleString("en-IN")}/mo
              </Text>

              {/* Toggle */}
              <Switch
                value={!!sub.isActive}
                onValueChange={(v) => toggleMutation.mutate({ id: sub.id, isActive: v })}
                trackColor={{ false: c.surface3, true: "rgba(125,212,160,0.4)" }}
                thumbColor={sub.isActive ? c.accent : c.text3}
                style={styles.toggle}
                disabled={toggleMutation.isPending}
              />

              {/* Delete */}
              <Pressable
                style={styles.deleteBtn}
                onPress={() => setPendingDelete({ id: sub.id, name: sub.name })}
                disabled={deleteMutation.isPending}
              >
                <Trash size={14} color={c.negative} />
              </Pressable>
            </View>
          ))
        )}

        {/* Savings tip */}
        {subs.length > 0 && (
          <View
            style={[
              styles.tipCard,
              {
                backgroundColor: c.accentDim,
                borderColor: c.accent,
                borderWidth: 1,
                borderRadius: 14,
                padding: 14,
                marginTop: 8,
              },
            ]}
          >
            <Text style={[styles.tipTitle, { color: c.accent }]}>{t("quickWin")}</Text>
            <Text style={[styles.tipText, { color: c.text2 }]}>
              {activeSubs.length > 0
                ? `You're spending ₹${monthlyTotal.toLocaleString("en-IN")}/month on subscriptions. That's ₹${annualTotal.toLocaleString("en-IN")}/year. Review inactive ones to save more.`
                : "All your subscriptions are paused. You're saving ₹" + monthlyTotal.toLocaleString("en-IN") + "/month!"}
            </Text>
          </View>
        )}
      </ScrollView>

      {/* Confirm Delete Modal */}
      <ConfirmModal
        visible={!!pendingDelete}
        title={t("removeSubscription")}
        message={pendingDelete ? `"${pendingDelete.name}" will be removed from your tracker.` : undefined}
        confirmLabel="Remove"
        onConfirm={() => {
          if (pendingDelete) deleteMutation.mutate(pendingDelete.id);
          setPendingDelete(null);
        }}
        onCancel={() => setPendingDelete(null)}
      />

      {/* Add Subscription Modal */}
      <Modal
        visible={showModal}
        animationType="slide"
        transparent
        onRequestClose={() => setShowModal(false)}
      >
        <Pressable style={styles.overlay} onPress={() => setShowModal(false)} />
        <KeyboardAvoidingView
          behavior={Platform.OS === "ios" ? "padding" : "height"}
          style={[styles.sheet, { backgroundColor: c.surface }]}
        >
          <View style={[styles.handle, { backgroundColor: c.surface3 }]} />
          <Text style={[styles.sheetTitle, { color: c.text1 }]}>{t("addSubscription")}</Text>

          {/* Icon picker */}
          <ScrollView
            horizontal
            showsHorizontalScrollIndicator={false}
            style={{ marginBottom: 14 }}
          >
            <View style={{ flexDirection: "row", gap: 8 }}>
              {SUB_ICONS.map((ic) => (
                <Pressable
                  key={ic}
                  style={[
                    styles.iconPickerBtn,
                    { backgroundColor: c.surface2, borderColor: c.border },
                    form.icon === ic && { borderColor: c.accent, backgroundColor: c.accentDim },
                  ]}
                  onPress={() => setForm((p) => ({ ...p, icon: ic }))}
                >
                  <Text style={{ fontSize: 20 }}>{ic}</Text>
                </Pressable>
              ))}
            </View>
          </ScrollView>

          <TextInput
            style={[styles.input, { backgroundColor: c.surface2, borderColor: c.border, color: c.text1 }]}
            value={form.name}
            onChangeText={(v) => setForm((p) => ({ ...p, name: v }))}
            placeholder={t("serviceNamePlaceholder")}
            placeholderTextColor={c.text3}
          />
          <TextInput
            style={[styles.input, { backgroundColor: c.surface2, borderColor: c.border, color: c.text1 }]}
            value={form.amount}
            onChangeText={(v) => setForm((p) => ({ ...p, amount: v }))}
            placeholder={t("monthlyAmountPlaceholder")}
            placeholderTextColor={c.text3}
            keyboardType="numeric"
          />
          <TextInput
            style={[styles.input, { backgroundColor: c.surface2, borderColor: c.border, color: c.text1 }]}
            value={form.renewalDate}
            onChangeText={(v) => setForm((p) => ({ ...p, renewalDate: v }))}
            placeholder={t("renewalDatePlaceholder")}
            placeholderTextColor={c.text3}
          />

          <Pressable
            style={[
              styles.submitBtn,
              { backgroundColor: c.accent },
              (!canSubmit || addMutation.isPending) && { opacity: 0.4 },
            ]}
            onPress={() =>
              addMutation.mutate({
                name: form.name.trim(),
                icon: form.icon,
                amount: parseFloat(form.amount),
                renewalDate: form.renewalDate.trim(),
                isActive: true,
              })
            }
            disabled={!canSubmit || addMutation.isPending}
          >
            {addMutation.isPending ? (
              <ActivityIndicator color="#0F1410" />
            ) : (
              <Text style={styles.submitText}>{t("addSubscription")}</Text>
            )}
          </Pressable>
        </KeyboardAvoidingView>
      </Modal>

      {/* Toast */}
      {toast.visible && (
        <View style={styles.toast} pointerEvents="none">
          <Text style={styles.toastText}>{toast.message}</Text>
        </View>
      )}
    </SafeAreaView>
  );
}

const styles = StyleSheet.create({
  safe: { flex: 1 },
  content: { paddingHorizontal: 16, paddingBottom: 32 },
  header: {
    flexDirection: "row",
    alignItems: "center",
    paddingTop: 16,
    paddingBottom: 16,
  },
  title: { fontSize: 22, fontWeight: "700", letterSpacing: -0.5 },
  subtitle: { fontSize: 12, marginTop: 2 },
  addBtn: {
    width: 36,
    height: 36,
    borderRadius: 12,
    alignItems: "center",
    justifyContent: "center",
    flexShrink: 0,
  },

  summaryCard: { borderRadius: 16, padding: 18, marginBottom: 20, borderWidth: 1 },
  summaryRow: { flexDirection: "row", alignItems: "center" },
  summaryItem: { flex: 1, alignItems: "center" },
  summaryLabel: { fontSize: 11, marginBottom: 4, textAlign: "center" },
  summaryAmt: { fontSize: 18, fontWeight: "700", textAlign: "center" },
  summaryDivider: { width: 1, height: 36 },

  sectionLabel: { fontSize: 11, fontWeight: "600", letterSpacing: 1, marginBottom: 10 },

  subCard: {
    flexDirection: "row",
    alignItems: "center",
    borderRadius: 14,
    padding: 12,
    marginBottom: 8,
    borderWidth: 1,
  },
  subIcon: {
    width: 42,
    height: 42,
    borderRadius: 11,
    alignItems: "center",
    justifyContent: "center",
    flexShrink: 0,
    marginRight: 10,
  },
  subIconText: { fontSize: 20 },
  subInfo: { flex: 1, minWidth: 0, marginRight: 8 },
  subName: { fontSize: 14, fontWeight: "600" },
  subMeta: { flexDirection: "row", alignItems: "center", gap: 4, marginTop: 3 },
  subMetaText: { fontSize: 11 },
  subAmt: { fontSize: 12, fontWeight: "500", flexShrink: 0 },
  toggle: { marginLeft: 6, flexShrink: 0 },
  deleteBtn: { padding: 6, marginLeft: 2, flexShrink: 0 },

  tipCard: { marginTop: 8 },
  tipTitle: { fontSize: 13, fontWeight: "600", marginBottom: 6 },
  tipText: { fontSize: 13, lineHeight: 20 },

  emptyState: { alignItems: "center", paddingTop: 48, paddingBottom: 24 },
  emptyTitle: { fontSize: 17, fontWeight: "700", marginBottom: 8 },
  emptyText: { fontSize: 13, textAlign: "center", lineHeight: 20, marginBottom: 20 },
  emptyBtn: { paddingHorizontal: 24, paddingVertical: 12, borderRadius: 14 },
  emptyBtnText: { fontSize: 14, fontWeight: "700", color: "#0F1410" },

  errorState: { paddingVertical: 24, alignItems: "center" },
  errorText: { fontSize: 13, textAlign: "center" },

  overlay: { flex: 1, backgroundColor: "rgba(0,0,0,0.5)" },
  sheet: {
    borderTopLeftRadius: 24,
    borderTopRightRadius: 24,
    padding: 24,
    paddingBottom: Platform.OS === "ios" ? 36 : 24,
  },
  handle: { width: 36, height: 4, borderRadius: 2, alignSelf: "center", marginBottom: 20 },
  sheetTitle: { fontSize: 18, fontWeight: "700", marginBottom: 16 },
  iconPickerBtn: {
    width: 44,
    height: 44,
    borderRadius: 12,
    alignItems: "center",
    justifyContent: "center",
    borderWidth: 1.5,
  },
  input: {
    height: 46,
    borderRadius: 12,
    borderWidth: 1,
    paddingHorizontal: 14,
    fontSize: 14,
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

  toast: {
    position: "absolute",
    bottom: 32,
    alignSelf: "center",
    backgroundColor: "rgba(20,40,28,0.95)",
    paddingHorizontal: 20,
    paddingVertical: 10,
    borderRadius: 24,
    borderWidth: 1,
    borderColor: "#7DD4A0",
  },
  toastText: { color: "#7DD4A0", fontSize: 13, fontWeight: "600" },
});
