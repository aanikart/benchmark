import { Stack } from "expo-router";
import { colors, fonts } from "../../theme/tokens";
export default function WalksLayout() {
  return (
    <Stack
      screenOptions={{
        headerStyle: { backgroundColor: colors.canvas },
        headerTintColor: colors.accent,
        headerTitleStyle: { fontFamily: fonts.display },
        contentStyle: { backgroundColor: colors.canvas },
      }}
    >
      <Stack.Screen name="new" options={{ title: "Add a walk entry" }} />
      <Stack.Screen name="[id]" options={{ title: "Your walk entry" }} />
    </Stack>
  );
}
