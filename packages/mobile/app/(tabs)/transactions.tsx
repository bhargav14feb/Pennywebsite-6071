import {
  View,
  Text,
  StyleSheet,
  FlatList,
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
import {
  MagnifyingGlass,
  Plus,
  Trash,
  X,
} from "phosphor-react-native";
import { api } from "../../lib/api";
import { useThemeColors, colors } from "../../lib/theme";
import { authClient } from "../../lib/auth";
import { ConfirmModal } from "../../components/ConfirmModal";
import { useToast } from "../../lib/useToast";
import { useI18n } from "../../lib/i18n";

const CATEGORY_ICONS: Record<string, string> = {
  "Food & Dining": "🍜",
  Shopping: "🛍️",
  Transport: "🚗",
  Entertainment: "🎮",
  Subscriptions: "📱",
  Health: "💊",
  Others: "📌",
};

const CATEGORIES = Object.keys(CATEGORY_ICONS);

function formatDate(dateStr: string, t: (k: string) => string) {
  const d = new Date(dateStr);
  const diff = Math.floor((Date.now() - d.getTime()) / 86400000);
  if (diff === 0) return t("todayLabel");
  if (diff === 1) return t("yesterday");
  return d.toLocaleDateString("en-IN", { month: "short", day: "numeric" });
}

export default function TransactionsScreen() {
  const c = useThemeColors();
  const queryClient = useQueryClient();
  const { t } = useI18n();
  const { data: sessionData } = authClient.useSession();
  const session = sessionData?.session;
  const { toast, showToast } = useToast();
  const [search, setSearch] = useState("");
  const [showModal, setShowModal] = useState(false);
  const [pendingDelete, setPendingDelete] = useState<{ id: string; desc: string } | null>(null);
  const [form, setForm] = useState({ description: "", amount: "", category: "Others" });

  const { data, isLoading, error } = useQuery({
    queryKey: ["transactions"],
    queryFn: async () => {
      const res = await api.transactions.$get();
      if (!res.ok) throw new Error(`HTTP ${res.status}`);
      return res.json();
    },
    enabled: !!session,
  });

  const addMutation = useMutation({
    mutationFn: async (tx: { description: string; amount: number; category: string }) => {
      const res = await api.transactions.$post({ json: tx });
      if (!res.ok) {
        const body = await res.json().catch(() => ({}));
        throw new Error((body as any)?.error || `HTTP ${res.status}`);
      }
      return res.json();
    },
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ["transactions"] });
      queryClient.invalidateQueries({ queryKey: ["insights"] });
      setShowModal(false);
      setForm({ description: "", amount: "", category: "Others" });
      showToast(t("transactionAdded"));
    },
    onError: (err: Error) => {
      showToast(err.message);
    },
  });

  const deleteMutation = useMutation({
    mutationFn: async (id: string) => {
      const res = await api.transactions[":id"].$delete({ param: { id } });
      if (!res.ok) throw new Error(`HTTP ${res.status}`);
      return res.json();
    },
    onMutate: async (id: string) => {
      await queryClient.cancelQueries({ queryKey: ["transactions"] });
      const previous = queryClient.getQueryData(["transactions"]);
      queryClient.setQueryData(["transactions"], (old: any) => {
        if (!old?.transactions) return old;
        return { ...old, transactions: old.transactions.filter((t: any) => t.id !== id) };
      });
      return { previous };
    },
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ["insights"] });
      showToast(t("transactionDeleted"));
    },
    onError: (err: Error, _id, ctx: any) => {
      if (ctx?.previous) queryClient.setQueryData(["transactions"], ctx.previous);
      showToast(err.message);
    },
    onSettled: () => {
      queryClient.invalidateQueries({ queryKey: ["transactions"] });
    },
  });

  const transactions = (data as any)?.transactions ?? [];

  const filtered = transactions.filter(
    (tx: any) =>
      tx.description?.toLowerCase().includes(search.toLowerCase()) ||
      tx.category?.toLowerCase().includes(search.toLowerCase())
  );

  const totalSpent = filtered.reduce((a: number, t: any) => a + Number(t.amount), 0);

  return (
    <SafeAreaView style={[s.safe, { backgroundColor: c.bg }]} edges={["top", "left", "right"]}>
      {/* Header */}
      <View style={s.header}>
        <View style={{ flex: 1, minWidth: 0, marginRight: 12 }}>
          <Text style={[s.title, { color: c.text1 }]}>{t("transactionsTitle")}</Text>
          <Text style={[s.subtitle, { color: c.text3 }]} numberOfLines={1}>
            {filtered.length} {t("entriesTotal")} · ₹{totalSpent.toLocaleString("en-IN")} {t("total")}
          </Text>
        </View>
        <Pressable style={[s.addBtn, { backgroundColor: c.accent }]} onPress={() => setShowModal(true)}>
          <Plus size={18} color="#0F1410" weight="bold" />
        </Pressable>
      </View>

      {/* Search */}
      <View style={[s.searchRow, { backgroundColor: c.surface, borderColor: c.border }]}>
        <MagnifyingGlass size={16} color={c.text3} />
        <TextInput
          style={[s.searchInput, { color: c.text1 }]}
          value={search}
          onChangeText={setSearch}
          placeholder={t("searchTransactions")}
          placeholderTextColor={c.text3}
        />
        {search.length > 0 && (
          <Pressable onPress={() => setSearch("")}>
            <X size={14} color={c.text3} />
          </Pressable>
        )}
      </View>

      {/* List */}
      {isLoading ? (
        <ActivityIndicator style={{ marginTop: 40 }} color={c.accent} />
      ) : error ? (
        <View style={s.empty}>
          <Text style={s.emptyEmoji}>⚠️</Text>
          <Text style={[s.emptyTitle, { color: c.text2 }]}>{t("somethingWentWrong")}</Text>
          <Text style={[s.emptyText, { color: c.text3 }]}>{(error as Error).message}</Text>
        </View>
      ) : (
        <FlatList
          data={filtered}
          keyExtractor={(item: any) => item.id?.toString() ?? item.description}
          contentContainerStyle={s.list}
          showsVerticalScrollIndicator={false}
          renderItem={({ item: tx }) => (
            <View style={[s.txRow, { borderBottomColor: c.borderLight }]}>
              <View style={[s.iconBox, { backgroundColor: c.surface2 }]}>
                <Text style={{ fontSize: 16 }}>
                  {CATEGORY_ICONS[tx.category] || "💳"}
                </Text>
              </View>
              <View style={{ flex: 1, minWidth: 0 }}>
                <Text style={[s.txDesc, { color: c.text1 }]} numberOfLines={1}>{tx.description}</Text>
                <Text style={[s.txMeta, { color: c.text3 }]} numberOfLines={1}>{formatDate(tx.date, t)} · {tx.category}</Text>
              </View>
              <Text style={[s.txAmt, { color: c.text1 }]}>−₹{Number(tx.amount).toLocaleString("en-IN")}</Text>
              <Pressable
                style={s.deleteBtn}
                onPress={() => setPendingDelete({ id: tx.id, desc: tx.description })}
              >
                <Trash size={14} color={c.negative} />
              </Pressable>
            </View>
          )}
          ListEmptyComponent={
            <View style={s.empty}>
              <Text style={s.emptyEmoji}>📭</Text>
              <Text style={[s.emptyTitle, { color: c.text2 }]}>{t("noTransactionsYet")}</Text>
              <Text style={[s.emptyText, { color: c.text3 }]}>{t("tapPlusToAdd")}</Text>
            </View>
          }
        />
      )}

      {/* Confirm Delete Modal */}
      <ConfirmModal
        visible={!!pendingDelete}
        title={t("deleteTransaction")}
        message={pendingDelete ? `"${pendingDelete.desc}" will be permanently deleted.` : undefined}
        confirmLabel="Delete"
        onConfirm={() => {
          if (pendingDelete) deleteMutation.mutate(pendingDelete.id);
          setPendingDelete(null);
        }}
        onCancel={() => setPendingDelete(null)}
      />

      {/* Add Modal */}
      <Modal visible={showModal} animationType="slide" transparent onRequestClose={() => setShowModal(false)}>
        <Pressable style={s.modalOverlay} onPress={() => setShowModal(false)} />
        <KeyboardAvoidingView
          behavior={Platform.OS === "ios" ? "padding" : "height"}
          style={[s.modalSheet, { backgroundColor: c.surface }]}
        >
          <View style={[s.modalHandle, { backgroundColor: c.surface3 }]} />
          <Text style={[s.modalTitle, { color: c.text1 }]}>{t("addTransaction")}</Text>

          <TextInput
            style={[s.input, { backgroundColor: c.surface2, borderColor: c.border, color: c.text1 }]}
            value={form.description}
            onChangeText={(v) => setForm((p) => ({ ...p, description: v }))}
            placeholder={t("descriptionPlaceholder")}
            placeholderTextColor={c.text3}
          />
          <TextInput
            style={[s.input, { backgroundColor: c.surface2, borderColor: c.border, color: c.text1 }]}
            value={form.amount}
            onChangeText={(v) => setForm((p) => ({ ...p, amount: v }))}
            placeholder={t("amountPlaceholder")}
            placeholderTextColor={c.text3}
            keyboardType="numeric"
          />

          <Text style={[s.inputLabel, { color: c.text3 }]}>{t("category")}</Text>
          <View style={s.catGrid}>
            {CATEGORIES.map((cat) => (
              <Pressable
                key={cat}
                style={[
                  s.catChip,
                  { backgroundColor: c.surface2, borderColor: c.border },
                  form.category === cat && { borderColor: c.accent, backgroundColor: c.accentDim },
                ]}
                onPress={() => setForm((p) => ({ ...p, category: cat }))}
              >
                <Text style={{ fontSize: 14 }}>{CATEGORY_ICONS[cat]}</Text>
                <Text style={[s.catChipText, { color: c.text2 }, form.category === cat && { color: c.accent }]}>
                  {cat.split(" ")[0]}
                </Text>
              </Pressable>
            ))}
          </View>

          <Pressable
            style={[s.submitBtn, { backgroundColor: c.accent }, (!form.description || !form.amount) && { opacity: 0.4 }]}
            onPress={() =>
              addMutation.mutate({
                description: form.description,
                amount: parseFloat(form.amount),
                category: form.category,
              })
            }
            disabled={addMutation.isPending || !form.description || !form.amount}
          >
            {addMutation.isPending ? (
              <ActivityIndicator size={16} color="#0F1410" />
            ) : (
              <Text style={s.submitText}>{t("addTransaction")}</Text>
            )}
          </Pressable>
        </KeyboardAvoidingView>
      </Modal>

      {/* Toast */}
      {toast.visible && (
        <View style={s.toast} pointerEvents="none">
          <Text style={s.toastText}>{toast.message}</Text>
        </View>
      )}
    </SafeAreaView>
  );
}

const s = StyleSheet.create({
  safe: { flex: 1, backgroundColor: colors.bg },
  header: {
    flexDirection: "row",
    justifyContent: "space-between",
    alignItems: "center",
    paddingHorizontal: 16,
    paddingTop: 16,
    paddingBottom: 12,
  },
  title: { fontSize: 22, fontWeight: "700", color: colors.text1, letterSpacing: -0.5 },
  subtitle: { fontSize: 12, color: colors.text3, marginTop: 2 },
  addBtn: {
    width: 36,
    height: 36,
    borderRadius: 12,
    backgroundColor: colors.accent,
    alignItems: "center",
    justifyContent: "center",
  },
  searchRow: {
    flexDirection: "row",
    alignItems: "center",
    gap: 10,
    marginHorizontal: 16,
    marginBottom: 12,
    paddingHorizontal: 12,
    height: 40,
    backgroundColor: colors.surface,
    borderRadius: 12,
    borderWidth: 1,
    borderColor: colors.border,
  },
  searchInput: { flex: 1, fontSize: 13, color: colors.text1 },
  list: { paddingHorizontal: 16, paddingBottom: 24 },
  txRow: {
    flexDirection: "row",
    alignItems: "center",
    gap: 10,
    paddingVertical: 10,
    borderBottomWidth: 1,
    borderBottomColor: colors.borderLight,
  },
  iconBox: {
    width: 38,
    height: 38,
    borderRadius: 10,
    backgroundColor: colors.surface,
    alignItems: "center",
    justifyContent: "center",
    flexShrink: 0,
  },
  txDesc: { fontSize: 13, color: colors.text1, fontWeight: "500" },
  txMeta: { fontSize: 11, color: colors.text3, marginTop: 2 },
  txAmt: { fontSize: 13, fontWeight: "500", color: colors.text1, flexShrink: 0 },
  deleteBtn: { padding: 6 },
  empty: { alignItems: "center", paddingTop: 60 },
  emptyEmoji: { fontSize: 40, marginBottom: 12 },
  emptyTitle: { fontSize: 16, fontWeight: "600", color: colors.text2 },
  emptyText: { fontSize: 13, color: colors.text3, marginTop: 4 },

  // Modal
  modalOverlay: { flex: 1, backgroundColor: "rgba(0,0,0,0.5)" },
  modalSheet: {
    backgroundColor: colors.surface,
    borderTopLeftRadius: 24,
    borderTopRightRadius: 24,
    padding: 24,
    paddingBottom: Platform.OS === "ios" ? 36 : 24,
  },
  modalHandle: {
    width: 36,
    height: 4,
    borderRadius: 2,
    backgroundColor: colors.surface3,
    alignSelf: "center",
    marginBottom: 20,
  },
  modalTitle: { fontSize: 18, fontWeight: "700", color: colors.text1, marginBottom: 16 },
  input: {
    height: 44,
    borderRadius: 12,
    backgroundColor: colors.surface2,
    borderWidth: 1,
    borderColor: colors.border,
    paddingHorizontal: 14,
    color: colors.text1,
    fontSize: 14,
    marginBottom: 10,
  },
  inputLabel: { fontSize: 12, color: colors.text3, marginBottom: 8, fontWeight: "500" },
  catGrid: { flexDirection: "row", flexWrap: "wrap", gap: 8, marginBottom: 16 },
  catChip: {
    flexDirection: "row",
    alignItems: "center",
    gap: 5,
    paddingHorizontal: 10,
    paddingVertical: 6,
    borderRadius: 8,
    backgroundColor: colors.surface2,
    borderWidth: 1,
    borderColor: colors.border,
  },
  catChipText: { fontSize: 11, color: colors.text2 },
  submitBtn: {
    height: 46,
    borderRadius: 14,
    backgroundColor: colors.accent,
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
