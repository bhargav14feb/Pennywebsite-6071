import { ScrollView, View, Text, Pressable, StyleSheet } from "react-native";
import { SafeAreaView } from "react-native-safe-area-context";
import { useRouter } from "expo-router";
import { ArrowLeft } from "phosphor-react-native";
import { useThemeColors } from "../lib/theme";
import { useI18n } from "../lib/i18n";

export default function PrivacyPolicyScreen() {
  const c = useThemeColors();
  const router = useRouter();
  const { lang } = useI18n();

  const sections = [
    {
      title: "Data Storage",
      body: "Penny stores your financial data (transactions, subscriptions, goals) on secure servers using encrypted databases. Your data is never sold or shared with third parties. All API requests use HTTPS/TLS encryption.",
    },
    {
      title: "PIN Security",
      body: "Your PIN is stored locally on your device using AsyncStorage. It is never transmitted to our servers. If you lose your PIN, you can reset it by signing out and back in. We recommend using a PIN only you know.",
    },
    {
      title: "AI Usage",
      body: "Penny uses an AI assistant (powered by a secure AI gateway) to help you analyze spending patterns and answer financial questions. Messages sent to the AI are processed in real-time and are not stored permanently on AI provider servers.",
    },
    {
      title: "Local Memory Handling",
      body: "App preferences (theme, language, PIN, biometric settings) are stored locally on your device using AsyncStorage. Clearing app data will remove these preferences. Uninstalling the app removes all local data.",
    },
    {
      title: "Subscriptions & Goals Storage",
      body: "All subscription and goal data is persisted in our secure cloud database, tied to your account. This data is backed up automatically and remains accessible if you reinstall the app and sign in again.",
    },
    {
      title: "Account Deletion",
      body: "You can request account deletion from the Security settings. Upon deletion, all your server-side data (transactions, goals, subscriptions) will be permanently removed within 30 days.",
    },
    {
      title: "Contact",
      body: "For privacy questions or data requests, contact us at: support@penny.app",
    },
  ];

  return (
    <SafeAreaView style={[styles.safe, { backgroundColor: c.bg }]} edges={["top", "left", "right"]}>
      <View style={[styles.header, { borderBottomColor: c.borderLight }]}>
        <Pressable style={[styles.back, { backgroundColor: c.surface2 }]} onPress={() => router.back()}>
          <ArrowLeft size={20} color={c.text1} />
        </Pressable>
        <Text style={[styles.title, { color: c.text1 }]}>Privacy Policy</Text>
        <View style={{ width: 38 }} />
      </View>
      <ScrollView contentContainerStyle={styles.content} showsVerticalScrollIndicator={false}>
        <Text style={[styles.updated, { color: c.text3 }]}>Last updated: May 2025</Text>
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
