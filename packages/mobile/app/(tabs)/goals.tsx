import {
  View,
  Text,
  StyleSheet,
  ScrollView,
  TextInput,
  Pressable,
  ActivityIndicator,
  Modal,
  KeyboardAvoidingView,
  Platform,
} from "react-native";
import { SafeAreaView } from "react-native-safe-area-context";
import { useQuery, useMutation, useQueryClient } from "@tanstack/react-query";
import { useState } from "react";
import { Plus, Trash, Sparkle, CaretDown, CaretUp } from "phosphor-react-native";
import { api } from "../../lib/api";
import { useThemeColors } from "../../lib/theme";
import { authClient } from "../../lib/auth";
import { ConfirmModal } from "../../components/ConfirmModal";
import { useToast } from "../../lib/useToast";
import { useI18n } from "../../lib/i18n";

const EMOJIS = ["🎯", "💻", "📱", "🕶️", "✈️", "🏠", "🚗", "📚", "🎮", "👟", "💍", "🎸"];

function estimateMonths(current: number, target: number): string {
  const remaining = target - current;
  if (remaining <= 0) return "Goal reached! 🎉";
  const months = Math.ceil(remaining / 5000);
  if (months <= 1) return "Less than a month away!";
  if (months <= 12) return `~${months} months at ₹5,000/mo`;
  return `~${Math.floor(months / 12)}y ${months % 12}m at ₹5,000/mo`;
}

function getAITip(goalName: string): string {
  const n = goalName.toLowerCase();
  if (n.includes("macbook") || n.includes("laptop") || n.includes("pc"))
    return "At ₹5,000/month savings rate, you'll reach your MacBook goal. Cutting dining out by 2x/week adds ₹1,600 more monthly.";
  if (n.includes("travel") || n.includes("trip") || n.includes("vacation"))
    return "Travel goals are best hit by setting up automatic monthly transfers. Small consistent amounts beat irregular large ones.";
  if (n.includes("phone") || n.includes("iphone") || n.includes("mobile"))
    return "Your current savings rate puts you close to this goal. Almost there!";
  if (n.includes("car") || n.includes("bike") || n.includes("vehicle"))
    return "Consider splitting this into a down-payment goal first. It feels more achievable and builds momentum.";
  return "Consistent small contributions beat irregular large ones. Try setting a fixed monthly saving amount for this goal.";
}

export default function GoalsScreen() {
  const c = useThemeColors();
  const queryClient = useQueryClient();
  const { t } = useI18n();
  const { data: session } = authClient.useSession();
  const { toast, showToast } = useToast();
  const [showModal, setShowModal] = useState(false);
  const [expandedId, setExpandedId] = useState<string | null>(null);
  const [addAmounts, setAddAmounts] = useState<Record<string, string>>({});
  const [pendingDeleteId, setPendingDeleteId] = useState<string | null>(null);
  const [form, setForm] = useState({
    name: "",
    emoji: "🎯",
    targetAmount: "",
    currentAmount: "0",
  });

  const { data, isLoading, error } = useQuery({
    queryKey: ["goals"],
    queryFn: async () => {
      const res = await api.goals.$get();
      if (!res.ok) throw new Error("Failed to load goals");
      return res.json();
    },
    enabled: !!session,
  });

  const addMutation = useMutation({
    mutationFn: async (goal: any) => {
      const res = await api.goals.$post({ json: goal });
      if (!res.ok) {
        const body = await res.json().catch(() => ({}));
        throw new Error((body as any)?.message || "Failed to create goal");
      }
      return res.json();
    },
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ["goals"] });
      setShowModal(false);
      setForm({ name: "", emoji: "🎯", targetAmount: "", currentAmount: "0" });
      showToast(t("goalCreated"));
    },
    onError: (e: Error) => showToast(e.message),
  });

  const updateMutation = useMutation({
    mutationFn: async ({ id, data }: { id: string; data: any }) => {
      const res = await (api.goals[":id"] as any).$patch({
        param: { id },
        json: data,
      });
      if (!res.ok) {
        const body = await res.json().catch(() => ({}));
        throw new Error((body as any)?.message || "Failed to update goal");
      }
      return res.json();
    },
    onSuccess: (_, vars) => {
      queryClient.invalidateQueries({ queryKey: ["goals"] });
      setAddAmounts((prev) => ({ ...prev, [vars.id]: "" }));
      showToast(t("progressSaved"));
    },
    onError: (e: Error) => showToast(e.message),
  });

  const deleteMutation = useMutation({
    mutationFn: async (id: string) => {
      const res = await (api.goals[":id"] as any).$delete({ param: { id } });
      if (!res.ok) throw new Error("Failed to delete goal");
      return res.json();
    },
    onMutate: async (id: string) => {
      await queryClient.cancelQueries({ queryKey: ["goals"] });
      const previous = queryClient.getQueryData(["goals"]);
      queryClient.setQueryData(["goals"], (old: any) => {
        if (!old?.goals) return old;
        return { ...old, goals: old.goals.filter((g: any) => g.id !== id) };
      });
      return { previous };
    },
    onSuccess: () => {
      showToast(t("goalDeleted"));
      setExpandedId(null);
    },
    onError: (e: Error, _id, ctx: any) => {
      if (ctx?.previous) queryClient.setQueryData(["goals"], ctx.previous);
      showToast(e.message);
    },
    onSettled: () => {
      queryClient.invalidateQueries({ queryKey: ["goals"] });
    },
  });

  const goals: any[] = (data as any)?.goals ?? [];
  const totalSaved = goals.reduce((a, g) => a + (g.currentAmount ?? 0), 0);
  const totalTarget = goals.reduce((a, g) => a + (g.targetAmount ?? 0), 0);
  const overallPct = totalTarget > 0 ? Math.min(100, Math.round((totalSaved / totalTarget) * 100)) : 0;

  const pendingDeleteGoal = goals.find((g) => g.id === pendingDeleteId);

  return (
    <SafeAreaView style={[styles.safe, { backgroundColor: c.bg }]} edges={["top", "left", "right"]}>
      <ScrollView showsVerticalScrollIndicator={false} contentContainerStyle={styles.content}>
        {/* Header */}
        <View style={styles.header}>
          <View style={{ flex: 1, minWidth: 0, marginRight: 12 }}>
            <Text style={[styles.title, { color: c.text1 }]}>{t("goalsTitle")}</Text>
            <Text style={[styles.subtitle, { color: c.text3 }]} numberOfLines={1}>
              {goals.length > 0
                ? `₹${Math.round(totalSaved).toLocaleString("en-IN")} of ₹${Math.round(totalTarget).toLocaleString("en-IN")}`
                : t("setFirstGoal")}
            </Text>
          </View>
          <Pressable
            style={[styles.addBtn, { backgroundColor: c.accent }]}
            onPress={() => setShowModal(true)}
          >
            <Plus size={18} color="#0F1410" weight="bold" />
          </Pressable>
        </View>

        {/* Overall Progress */}
        {goals.length > 0 && (
          <View style={[styles.progressCard, { backgroundColor: c.surface, borderColor: c.border }]}>
            <View style={styles.progressCardHeader}>
              <Text style={[styles.progressCardLabel, { color: c.text3 }]}>{t("overallProgress")}</Text>
              <Text style={[styles.progressCardPct, { color: c.text1 }]}>{overallPct}%</Text>
            </View>
            <View style={[styles.track, { backgroundColor: c.surface3 }]}>
              <View style={[styles.fill, { width: `${overallPct}%` as any, backgroundColor: c.accent }]} />
            </View>
            <Text style={[styles.progressCardSub, { color: c.text3 }]}>
              {goals.length} {goals.length !== 1 ? t("activeGoals") : t("activeGoal")}
            </Text>
          </View>
        )}

        {/* Goals */}
        {isLoading ? (
          <ActivityIndicator color={c.accent} style={{ marginTop: 40 }} />
        ) : error ? (
          <View style={styles.empty}>
            <Text style={[{ fontSize: 13, color: c.negative, textAlign: "center" }]}>
              Could not load goals. Check your connection.
            </Text>
          </View>
        ) : goals.length === 0 ? (
          <View style={styles.empty}>
            <Text style={{ fontSize: 48 }}>🎯</Text>
            <Text style={[styles.emptyTitle, { color: c.text1 }]}>{t("setFirstGoalTitle")}</Text>
            <Text style={[styles.emptyText, { color: c.text3 }]}>{t("setFirstGoalText")}</Text>
            <Pressable
              style={[styles.createBtn, { backgroundColor: c.accent }]}
              onPress={() => setShowModal(true)}
            >
              <Text style={styles.createBtnText}>{t("createGoal")}</Text>
            </Pressable>
          </View>
        ) : (
          goals.map((goal: any) => {
            const cur = goal.currentAmount ?? 0;
            const tar = goal.targetAmount ?? 1;
            const pct = Math.min(100, Math.round((cur / tar) * 100));
            const remaining = Math.max(0, tar - cur);
            const isExpanded = expandedId === goal.id;
            const addAmt = addAmounts[goal.id] ?? "";

            return (
              <View
                key={goal.id}
                style={[styles.goalCard, { backgroundColor: c.surface, borderColor: c.border }]}
              >
                <Pressable
                  style={styles.goalCardMain}
                  onPress={() => setExpandedId(isExpanded ? null : goal.id)}
                >
                  <View style={[styles.goalIconWrap, { backgroundColor: c.accentDim }]}>
                    <Text style={{ fontSize: 22 }}>{goal.emoji}</Text>
                  </View>
                  <View style={{ flex: 1, minWidth: 0 }}>
                    <View style={styles.goalTitleRow}>
                      <Text
                        style={[styles.goalName, { color: c.text1 }]}
                        numberOfLines={1}
                        ellipsizeMode="tail"
                      >
                        {goal.name}
                      </Text>
                      <View style={styles.goalTitleRight}>
                        <View style={[styles.pctBadge, { backgroundColor: c.accentDim }]}>
                          <Text style={[styles.pctText, { color: c.accent }]}>{pct}%</Text>
                        </View>
                        {isExpanded ? (
                          <CaretUp size={16} color={c.text3} />
                        ) : (
                          <CaretDown size={16} color={c.text3} />
                        )}
                      </View>
                    </View>
                    <Text style={[styles.goalSub, { color: c.text3 }]} numberOfLines={1}>
                      ₹{Math.round(cur).toLocaleString("en-IN")} of ₹{Math.round(tar).toLocaleString("en-IN")}
                    </Text>
                    <View style={[styles.track, { marginTop: 10, backgroundColor: c.surface3 }]}>
                      <View
                        style={[styles.fill, { width: `${pct}%` as any, backgroundColor: c.accent }]}
                      />
                    </View>
                    <Text style={[styles.goalEst, { color: c.text3 }]}>
                      {estimateMonths(cur, tar)}
                    </Text>
                  </View>
                </Pressable>

                {isExpanded && (
                  <View style={[styles.goalExpanded, { borderTopColor: c.borderLight }]}>
                    {/* AI Tip */}
                    <View style={[styles.aiTip, { backgroundColor: c.accentDim }]}>
                      <Sparkle size={14} color={c.accent} weight="fill" />
                      <Text style={[styles.aiTipText, { color: c.text2 }]}>
                        {getAITip(goal.name)}
                      </Text>
                    </View>

                    {/* Add savings */}
                    <View style={styles.addSavingsRow}>
                      <TextInput
                        style={[
                          styles.addSavingsInput,
                          { backgroundColor: c.surface2, borderColor: c.border, color: c.text1 },
                        ]}
                        value={addAmt}
                        onChangeText={(v) =>
                          setAddAmounts((prev) => ({ ...prev, [goal.id]: v }))
                        }
                        placeholder={`Add (₹${remaining.toLocaleString("en-IN")} ${t("addSavingsLeft")})`}
                        placeholderTextColor={c.text3}
                        keyboardType="numeric"
                      />
                      <Pressable
                        style={[
                          styles.saveBtn,
                          { backgroundColor: c.accent },
                          (!addAmt || updateMutation.isPending) && { opacity: 0.4 },
                        ]}
                        onPress={() => {
                          if (!addAmt) return;
                          const parsed = parseFloat(addAmt);
                          if (isNaN(parsed) || parsed <= 0) {
                            showToast(t("invalidAmount") + ": " + t("enterPositiveNumber"));
                            return;
                          }
                          updateMutation.mutate({
                            id: goal.id,
                            data: { currentAmount: cur + parsed },
                          });
                        }}
                        disabled={!addAmt || updateMutation.isPending}
                      >
                        {updateMutation.isPending ? (
                          <ActivityIndicator size={14} color="#0F1410" />
                        ) : (
                          <Text style={styles.saveBtnText}>{t("save")}</Text>
                        )}
                      </Pressable>
                    </View>

                    {/* Delete */}
                    <Pressable
                      style={styles.deleteRow}
                      onPress={() => setPendingDeleteId(goal.id)}
                      disabled={deleteMutation.isPending}
                    >
                      <Trash size={13} color={c.negative} />
                      <Text style={[styles.deleteText, { color: c.negative }]}>{t("deleteGoal")}</Text>
                    </Pressable>
                  </View>
                )}
              </View>
            );
          })
        )}
      </ScrollView>

      {/* Confirm Delete Modal */}
      <ConfirmModal
        visible={!!pendingDeleteId}
        title={t("deleteGoalTitle")}
        message={pendingDeleteGoal ? `"${pendingDeleteGoal.name}" will be permanently removed.` : undefined}
        confirmLabel="Delete"
        onConfirm={() => {
          if (pendingDeleteId) deleteMutation.mutate(pendingDeleteId);
          setPendingDeleteId(null);
        }}
        onCancel={() => setPendingDeleteId(null)}
      />

      {/* Add Goal Modal */}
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
          <Text style={[styles.sheetTitle, { color: c.text1 }]}>{t("newGoal")}</Text>

          <ScrollView
            horizontal
            showsHorizontalScrollIndicator={false}
            style={{ marginBottom: 14 }}
          >
            <View style={{ flexDirection: "row", gap: 8 }}>
              {EMOJIS.map((e) => (
                <Pressable
                  key={e}
                  style={[
                    styles.emojiBtn,
                    { backgroundColor: c.surface2, borderColor: c.border },
                    form.emoji === e && { borderColor: c.accent, backgroundColor: c.accentDim },
                  ]}
                  onPress={() => setForm((p) => ({ ...p, emoji: e }))}
                >
                  <Text style={{ fontSize: 20 }}>{e}</Text>
                </Pressable>
              ))}
            </View>
          </ScrollView>

          <TextInput
            style={[styles.input, { backgroundColor: c.surface2, borderColor: c.border, color: c.text1 }]}
            value={form.name}
            onChangeText={(v) => setForm((p) => ({ ...p, name: v }))}
            placeholder={t("goalNamePlaceholder")}
            placeholderTextColor={c.text3}
          />
          <TextInput
            style={[styles.input, { backgroundColor: c.surface2, borderColor: c.border, color: c.text1 }]}
            value={form.targetAmount}
            onChangeText={(v) => setForm((p) => ({ ...p, targetAmount: v }))}
            placeholder={t("targetAmountPlaceholder")}
            placeholderTextColor={c.text3}
            keyboardType="numeric"
          />
          <TextInput
            style={[styles.input, { backgroundColor: c.surface2, borderColor: c.border, color: c.text1 }]}
            value={form.currentAmount}
            onChangeText={(v) => setForm((p) => ({ ...p, currentAmount: v }))}
            placeholder={t("alreadySavedPlaceholder")}
            placeholderTextColor={c.text3}
            keyboardType="numeric"
          />

          <Pressable
            style={[
              styles.submitBtn,
              { backgroundColor: c.accent },
              (!form.name || !form.targetAmount || addMutation.isPending) && { opacity: 0.4 },
            ]}
            onPress={() =>
              addMutation.mutate({
                name: form.name.trim(),
                emoji: form.emoji,
                targetAmount: parseFloat(form.targetAmount),
                currentAmount: parseFloat(form.currentAmount || "0"),
              })
            }
            disabled={!form.name || !form.targetAmount || addMutation.isPending}
          >
            {addMutation.isPending ? (
              <ActivityIndicator size={16} color="#0F1410" />
            ) : (
              <Text style={styles.submitText}>{t("createGoal")}</Text>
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
    justifyContent: "space-between",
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

  progressCard: { borderRadius: 16, padding: 16, marginBottom: 14, borderWidth: 1 },
  progressCardHeader: {
    flexDirection: "row",
    justifyContent: "space-between",
    marginBottom: 12,
  },
  progressCardLabel: { fontSize: 12, fontWeight: "500" },
  progressCardPct: { fontSize: 22, fontWeight: "700" },
  track: { height: 6, borderRadius: 3, overflow: "hidden" },
  fill: { height: "100%", borderRadius: 3 },
  progressCardSub: { fontSize: 11, marginTop: 8 },

  goalCard: { borderRadius: 16, marginBottom: 12, borderWidth: 1, overflow: "hidden" },
  goalCardMain: { padding: 16, flexDirection: "row", gap: 12, alignItems: "flex-start" },
  goalIconWrap: {
    width: 48,
    height: 48,
    borderRadius: 14,
    alignItems: "center",
    justifyContent: "center",
    flexShrink: 0,
  },
  goalTitleRow: {
    flexDirection: "row",
    justifyContent: "space-between",
    alignItems: "center",
    marginBottom: 4,
  },
  goalName: { fontSize: 15, fontWeight: "600", flex: 1, marginRight: 8 },
  goalTitleRight: { flexDirection: "row", alignItems: "center", gap: 6, flexShrink: 0 },
  goalSub: { fontSize: 12 },
  goalEst: { fontSize: 11, marginTop: 6 },
  pctBadge: { paddingHorizontal: 7, paddingVertical: 2, borderRadius: 99 },
  pctText: { fontSize: 10, fontWeight: "600" },

  goalExpanded: { paddingHorizontal: 16, paddingBottom: 16, borderTopWidth: 1, paddingTop: 14 },
  aiTip: {
    flexDirection: "row",
    gap: 8,
    alignItems: "flex-start",
    borderRadius: 10,
    padding: 12,
    marginBottom: 12,
  },
  aiTipText: { fontSize: 13, lineHeight: 20, flex: 1 },
  addSavingsRow: { flexDirection: "row", gap: 8, marginBottom: 12 },
  addSavingsInput: {
    flex: 1,
    height: 42,
    borderRadius: 10,
    borderWidth: 1,
    paddingHorizontal: 12,
    fontSize: 13,
  },
  saveBtn: {
    paddingHorizontal: 18,
    height: 42,
    borderRadius: 10,
    alignItems: "center",
    justifyContent: "center",
    minWidth: 60,
  },
  saveBtnText: { fontSize: 13, fontWeight: "700", color: "#0F1410" },
  deleteRow: { flexDirection: "row", alignItems: "center", gap: 6 },
  deleteText: { fontSize: 13 },

  empty: { alignItems: "center", paddingTop: 60, gap: 10 },
  emptyTitle: { fontSize: 18, fontWeight: "700" },
  emptyText: { fontSize: 14, textAlign: "center", lineHeight: 22 },
  createBtn: { marginTop: 8, paddingHorizontal: 24, paddingVertical: 12, borderRadius: 14 },
  createBtnText: { fontSize: 14, fontWeight: "700", color: "#0F1410" },

  overlay: { flex: 1, backgroundColor: "rgba(0,0,0,0.5)" },
  sheet: {
    borderTopLeftRadius: 24,
    borderTopRightRadius: 24,
    padding: 24,
    paddingBottom: Platform.OS === "ios" ? 36 : 24,
  },
  handle: { width: 36, height: 4, borderRadius: 2, alignSelf: "center", marginBottom: 20 },
  sheetTitle: { fontSize: 18, fontWeight: "700", marginBottom: 16 },
  emojiBtn: {
    width: 42,
    height: 42,
    borderRadius: 12,
    alignItems: "center",
    justifyContent: "center",
    borderWidth: 1.5,
  },
  input: {
    height: 44,
    borderRadius: 12,
    borderWidth: 1,
    paddingHorizontal: 14,
    fontSize: 14,
    marginBottom: 10,
  },
  submitBtn: {
    height: 46,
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
