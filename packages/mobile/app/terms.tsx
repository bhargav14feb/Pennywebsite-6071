import { ScrollView, View, Text, Pressable, StyleSheet } from "react-native";
import { SafeAreaView } from "react-native-safe-area-context";
import { useRouter } from "expo-router";
import { ArrowLeft } from "phosphor-react-native";
import { useThemeColors } from "../lib/theme";

export default function TermsScreen() {
  const c = useThemeColors();
  const router = useRouter();

  const sections = [
    {
      title: "1. Acceptance of Terms",
      body: "By using Penny, you agree to these Terms of Service. If you do not agree, please do not use the app.",
    },
    {
      title: "2. Use of the Service",
      body: "Penny is a personal finance management app. You agree to use it only for lawful purposes and not to misuse or attempt to access it through unauthorized means.",
    },
    {
      title: "3. Account Responsibility",
      body: "You are responsible for maintaining the confidentiality of your account credentials and PIN. Notify us immediately of any unauthorized access.",
    },
    {
      title: "4. Data Accuracy",
      body: "You are responsible for the accuracy of financial data you enter. Penny does not verify the accuracy of transactions, subscriptions, or goals you create.",
    },
    {
      title: "5. AI Disclaimer",
      body: "The AI assistant provides general financial insights for informational purposes only. It is not a substitute for professional financial advice. We are not liable for decisions made based on AI output.",
    },
    {
      title: "6. Limitation of Liability",
      body: "Penny is provided 'as is'. We are not liable for any indirect, incidental, or consequential damages arising from your use of the app.",
    },
    {
      title: "7. Termination",
      body: "We reserve the right to suspend or terminate accounts that violate these terms. You may delete your account at any time from the Security settings.",
    },
    {
      title: "8. Changes to Terms",
      body: "We may update these terms from time to time. Continued use of the app after changes constitutes acceptance of the new terms.",
    },
    {
      title: "9. Contact",
      body: "For questions about these terms, contact us at: support@penny.app",
    },
  ];

  return (
    <SafeAreaView style={[styles.safe, { backgroundColor: c.bg }]} edges={["top", "left", "right"]}>
      <View style={[styles.header, { borderBottomColor: c.borderLight }]}>
        <Pressable style={[styles.back, { backgroundColor: c.surface2 }]} onPress={() => router.back()}>
          <ArrowLeft size={20} color={c.text1} />
        </Pressable>
        <Text style={[styles.title, { color: c.text1 }]}>Terms of Service</Text>
        <View style={{ width: 38 }} />
      </View>
      <ScrollView contentContainerStyle={styles.content} showsVerticalScrollIndicator={false}>
        <Text style={[styles.updated, { color: c.text3 }]}>Effective: May 2025</Text>
        {sections.map((s, i) => (
          <View key={i} style={[styles.section, { backgroundColor: c.surface, borderColor: c.border }]}>
            <Text style={[styles.sectionTitle, { color: c.accent }]}>{s.title}</Text>
            <Text style={[styles.sectionBody, { color: c.text2 }]}>{s.body}</Text>
          </View>
        ))}
        <Text style={[styles.footer, { color: c.text3 }]}>© 2025 Penny. All rights reserved.</Text>
      </ScrollView>
    </SafeAreaView>
  );
}

const styles = StyleSheet.create({
  safe: { flex: 1 },
  header: {
    flexDirection: "row",
    alignItems: "center",
    justifyContent: "space-between",
    paddingHorizontal: 16,
    paddingVertical: 14,
    borderBottomWidth: 1,
  },
  back: { width: 38, height: 38, borderRadius: 12, alignItems: "center", justifyContent: "center" },
  title: { fontSize: 17, fontWeight: "700" },
  content: { padding: 16, gap: 10, paddingBottom: 40 },
  updated: { fontSize: 12, marginBottom: 4 },
  section: { borderRadius: 16, borderWidth: 1, padding: 16, gap: 6 },
  sectionTitle: { fontSize: 14, fontWeight: "700" },
  sectionBody: { fontSize: 13, lineHeight: 20 },
  footer: { fontSize: 11, textAlign: "center", marginTop: 8 },
});
