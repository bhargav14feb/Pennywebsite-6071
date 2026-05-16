/**
 * Cross-platform inline toast overlay.
 * Usage: <Toast visible={toast.visible} message={toast.message} />
 */
import { View, Text, StyleSheet } from "react-native";
import { useThemeColors } from "../lib/theme";

interface Props {
  visible: boolean;
  message: string;
  type?: "success" | "error" | "info";
}

export function Toast({ visible, message, type = "success" }: Props) {
  const c = useThemeColors();
  if (!visible) return null;

  const bgColor =
    type === "error" ? c.negative :
    type === "info"  ? c.surface3 :
    c.accent;

  const textColor = type === "error" ? "#fff" : "#0F1410";

  return (
    <View style={[styles.container, { backgroundColor: bgColor }]}>
      <Text style={[styles.text, { color: textColor }]}>{message}</Text>
    </View>
  );
}

const styles = StyleSheet.create({
  container: {
    position: "absolute",
    bottom: 100,
    left: 24,
    right: 24,
    borderRadius: 14,
    paddingVertical: 12,
    paddingHorizontal: 20,
    alignItems: "center",
    shadowColor: "#000",
    shadowOpacity: 0.25,
    shadowRadius: 12,
    shadowOffset: { width: 0, height: 4 },
    elevation: 10,
    zIndex: 9999,
  },
  text: { fontSize: 14, fontWeight: "600" },
});
