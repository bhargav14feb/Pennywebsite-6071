import { ScrollView, View, Text, Pressable, StyleSheet, Linking } from "react-native";
import { SafeAreaView } from "react-native-safe-area-context";
import { useRouter } from "expo-router";
import { ArrowLeft, Envelope, XLogo, Bug, Lightbulb } from "phosphor-react-native";
import { useThemeColors } from "../lib/theme";
import { useI18n } from "../lib/i18n";

export default function ContactScreen() {
  const c = useThemeColors();
  const router = useRouter();
  const { t } = useI18n();

  const options = [
    {
      icon: Envelope,
      title: t("emailSupport"),
      subtitle: "bhargavmahajan07@gmail.com",
      onPress: () => Linking.openURL("mailto:bhargavmahajan07@gmail.com"),
    },
    {
      icon: XLogo,
      title: t("followOnX"),
      subtitle: "@bhargavlearns",
      onPress: () => Linking.openURL("https://x.com/bhargavlearns"),
    },
    {
      icon: Bug,
      title: t("reportBug"),
      subtitle: "bhargavmahajan07@gmail.com",
      onPress: () =>
        Linking.openURL(
          "mailto:bhargavmahajan07@gmail.com?subject=Bug%20Report%20-%20Penny&body=Describe%20the%20bug%20here..."
        ),
    },
    {
      icon: Lightbulb,
      title: t("requestFeature"),
      subtitle: "bhargavmahajan07@gmail.com",
      onPress: () =>
        Linking.openURL(
          "mailto:bhargavmahajan07@gmail.com?subject=Feature%20Request%20-%20Penny&body=Describe%20your%20idea%20here..."
        ),
    },
  ];

  return (
    <SafeAreaView style={[styles.safe, { backgroundColor: c.bg }]} edges={["top", "left", "right"]}>
      <View style={[styles.header, { borderBottomColor: c.borderLight }]}>
        <Pressable style={[styles.back, { backgroundColor: c.surface2 }]} onPress={() => router.back()}>
          <ArrowLeft size={20} color={c.text1} />
        </Pressable>
        <Text style={[styles.title, { color: c.text1 }]}>{t("contactTitle")}</Text>
        <View style={{ width: 38 }} />
      </View>
      <ScrollView contentContainerStyle={styles.content} showsVerticalScrollIndicator={false}>
        <View style={[styles.heroBanner, { backgroundColor: c.accentDim, borderColor: c.border }]}>
          <Text style={[styles.heroTitle, { color: c.accent }]}>{t("contactHeroTitle")}</Text>
          <Text style={[styles.heroSub, { color: c.text2 }]}>{t("contactHeroSub")}</Text>
        </View>

        <View style={[styles.group, { backgroundColor: c.surface, borderColor: c.border }]}>
          {options.map((opt, i) => (
            <Pressable
              key={i}
              style={[
                styles.row,
                { borderBottomColor: c.borderLight },
                i === options.length - 1 && { borderBottomWidth: 0 },
              ]}
              onPress={opt.onPress}
            >
              <View style={[styles.iconBox, { backgroundColor: c.accentDim }]}>
                <opt.icon size={20} color={c.accent} weight="regular" />
              </View>
              <View style={{ flex: 1 }}>
                <Text style={[styles.rowTitle, { color: c.text1 }]}>{opt.title}</Text>
                <Text style={[styles.rowSub, { color: c.text3 }]}>{opt.subtitle}</Text>
              </View>
            </Pressable>
          ))}
        </View>

        <View style={[styles.faqCard, { backgroundColor: c.surface, borderColor: c.border }]}>
          <Text style={[styles.faqTitle, { color: c.text1 }]}>{t("commonQuestions")}</Text>
          {[
            ["How do I reset my PIN?", "Go to Security settings → Change PIN. If you forgot it, sign out and back in."],
            ["Is my data backed up?", "Yes — all transactions, goals and subscriptions sync to our secure cloud."],
            ["Can I use Penny offline?", "The app requires internet to sync data and use the AI assistant."],
            ["How do I export my data?", "Go to Security settings → Export Data to copy all your data to clipboard."],
          ].map(([q, a], i) => (
            <View key={i} style={[styles.faqItem, i > 0 && { borderTopWidth: 1, borderTopColor: c.borderLight }]}>
              <Text style={[styles.faqQ, { color: c.text1 }]}>{q}</Text>
              <Text style={[styles.faqA, { color: c.text3 }]}>{a}</Text>
            </View>
          ))}
        </View>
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
  content: { padding: 16, gap: 12, paddingBottom: 40 },
  heroBanner: {
    borderRadius: 16,
    padding: 20,
    borderWidth: 1,
    gap: 6,
  },
  heroTitle: { fontSize: 18, fontWeight: "700" },
  heroSub: { fontSize: 13, lineHeight: 20 },
  group: { borderRadius: 16, borderWidth: 1, overflow: "hidden" },
  row: {
    flexDirection: "row",
    alignItems: "center",
    gap: 14,
    padding: 16,
    borderBottomWidth: 1,
  },
  iconBox: {
    width: 40,
    height: 40,
    borderRadius: 12,
    alignItems: "center",
    justifyContent: "center",
  },
  rowTitle: { fontSize: 15, fontWeight: "600" },
  rowSub: { fontSize: 12, marginTop: 2 },
  faqCard: { borderRadius: 16, borderWidth: 1, overflow: "hidden", padding: 16, gap: 0 },
  faqTitle: { fontSize: 15, fontWeight: "700", marginBottom: 12 },
  faqItem: { paddingVertical: 10, gap: 4 },
  faqQ: { fontSize: 13, fontWeight: "600" },
  faqA: { fontSize: 12, lineHeight: 18 },
});
