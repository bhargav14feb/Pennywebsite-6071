import { Tabs } from "expo-router";
import { View, StyleSheet } from "react-native";
import { useSafeAreaInsets } from "react-native-safe-area-context";
import {
  House,
  ArrowsLeftRight,
  Target,
  CreditCard,
  UserCircle,
  Sparkle,
} from "phosphor-react-native";
import { useThemeColors } from "../../lib/theme";

function TabIcon({
  icon: Icon,
  focused,
  c,
}: {
  icon: React.ComponentType<any>;
  focused: boolean;
  c: ReturnType<typeof useThemeColors>;
}) {
  return (
    <View style={[
      styles.iconWrap,
      focused && { backgroundColor: c.accentDim },
    ]}>
      <Icon
        size={21}
        weight={focused ? "fill" : "regular"}
        color={focused ? c.accent : c.text3}
      />
    </View>
  );
}

export default function TabLayout() {
  const c = useThemeColors();
  const insets = useSafeAreaInsets();

  return (
    <Tabs
      screenOptions={{
        headerShown: false,
        tabBarShowLabel: false,
        tabBarStyle: {
          backgroundColor: c.surface,
          borderTopColor: c.borderLight,
          borderTopWidth: 1,
          height: 54 + insets.bottom,
          paddingBottom: insets.bottom,
          paddingTop: 5,
          elevation: 0,
          shadowOpacity: 0,
        },
        tabBarItemStyle: {
          paddingVertical: 3,
        },
      }}
    >
      <Tabs.Screen
        name="index"
        options={{
          tabBarIcon: ({ focused }) => <TabIcon icon={House} focused={focused} c={c} />,
        }}
      />
      <Tabs.Screen
        name="transactions"
        options={{
          tabBarIcon: ({ focused }) => <TabIcon icon={ArrowsLeftRight} focused={focused} c={c} />,
        }}
      />
      {/* Chat — center, pill shape */}
      <Tabs.Screen
        name="chat"
        options={{
          tabBarIcon: ({ focused }) => (
            <View style={[
              styles.chatBtn,
              { backgroundColor: c.accent },
              focused && { shadowColor: c.accent, shadowOpacity: 0.35, shadowRadius: 12, shadowOffset: { width: 0, height: 3 } },
            ]}>
              <Sparkle size={22} weight="fill" color="#0B0F0C" />
            </View>
          ),
        }}
      />
      <Tabs.Screen
        name="goals"
        options={{
          tabBarIcon: ({ focused }) => <TabIcon icon={Target} focused={focused} c={c} />,
        }}
      />
      <Tabs.Screen
        name="subscriptions"
        options={{
          tabBarIcon: ({ focused }) => <TabIcon icon={CreditCard} focused={focused} c={c} />,
        }}
      />
      <Tabs.Screen
        name="profile"
        options={{
          tabBarIcon: ({ focused }) => <TabIcon icon={UserCircle} focused={focused} c={c} />,
        }}
      />
      {/* Hidden */}
      <Tabs.Screen name="insights" options={{ href: null }} />
    </Tabs>
  );
}

const styles = StyleSheet.create({
  iconWrap: {
    width: 42,
    height: 34,
    borderRadius: 10,
    alignItems: "center",
    justifyContent: "center",
  },
  chatBtn: {
    width: 50,
    height: 38,
    borderRadius: 14,
    alignItems: "center",
    justifyContent: "center",
    elevation: 4,
  },
});
