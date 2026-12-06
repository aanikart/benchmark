import { Stack } from "expo-router";
import { colors, fonts } from "../../../theme/tokens";

export default function SavedLayout() {
  return (
    <Stack
      screenOptions={{
        headerStyle: { backgroundColor: colors.canvas },
        headerShadowVisible: false,
        headerTintColor: colors.accent,
        headerTitleStyle: { fontFamily: fonts.display, fontSize: 24, color: colors.text },
        headerBackButtonDisplayMode: "minimal",
        contentStyle: { backgroundColor: colors.canvas },
      }}
    >
      <Stack.Screen name="index" options={{ title: "Your walks" }} />
      <Stack.Screen name="[id]" options={{ title: "A kept walk" }} />
    </Stack>
  );
}
