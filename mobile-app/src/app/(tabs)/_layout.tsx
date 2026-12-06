import { Ionicons } from "@expo/vector-icons";
import { Tabs } from "expo-router/js-tabs";
import type { BottomTabBarProps } from "expo-router/js-tabs";
import { Pressable, StyleSheet, View, useWindowDimensions } from "react-native";
import { GlassSurface } from "../../components/Glass";
import { AppText } from "../../components/Typography";
import { colors } from "../../theme/tokens";

function GlassTabs({ state, emitter, navigateToTab, insets }: BottomTabBarProps) {
  const { width } = useWindowDimensions();
  const margin = Math.max(16, (width - 720) / 2);
  return (
    <View style={[styles.position, { bottom: insets.bottom + 10, left: margin, right: margin }]}>
      <GlassSurface material="control" style={styles.bar}>
        {state.routes.map((route, index) => {
          const selected = index === state.index;
          const plan = route.name === "plan";
          const checkins = route.name === "checkins";
          const label = plan ? "Plan" : checkins ? "Check-ins" : "My walks";
          return (
            <Pressable key={route.key} accessibilityRole="tab" accessibilityLabel={plan ? "Plan a walk" : checkins ? "Walking check-ins" : "Your saved walks"}
              accessibilityState={{ selected }} onPress={() => {
                const event = emitter.emit({ type: "tabPress", target: route.key, canPreventDefault: true });
                if (!selected && !event.defaultPrevented) navigateToTab(route.key);
              }} onLongPress={() => emitter.emit({ type: "tabLongPress", target: route.key })}
              style={({ pressed }) => [styles.tab, selected && styles.selected, pressed && { backgroundColor: colors.accentSoft }]}>
              <Ionicons name={plan ? "trail-sign-outline" : checkins ? "body-outline" : "book-outline"} size={23} color={selected ? colors.accentDark : colors.secondary} />
              <AppText style={[styles.label, selected && { color: colors.accentDark }]}>{label}</AppText>
            </Pressable>
          );
        })}
      </GlassSurface>
    </View>
  );
}
export default function TabsLayout() {
  return <Tabs tabBar={(props) => <GlassTabs {...props} />} screenOptions={{ headerShown: false }}>
    <Tabs.Screen name="plan" options={{ title: "Plan" }} />
    <Tabs.Screen name="checkins" options={{ title: "Check-ins" }} />
    <Tabs.Screen name="saved" options={{ title: "My walks" }} />
  </Tabs>;
}
const styles = StyleSheet.create({
  position: { position: "absolute", left: 16, right: 16 },
  bar: { borderRadius: 32, padding: 6, flexDirection: "row", gap: 6 },
  tab: { flex: 1, minHeight: 54, borderRadius: 26, flexDirection: "column", alignItems: "center", justifyContent: "center", gap: 3, paddingVertical: 8, paddingHorizontal: 4 },
  selected: { backgroundColor: colors.accentSoft, borderWidth: 1, borderColor: colors.glassEdge },
  label: { flexShrink: 1, fontSize: 14, color: colors.secondary, fontWeight: "500" },
});
