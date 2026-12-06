import { Stack } from "expo-router";
import { colors, fonts } from "../../../theme/tokens";
export default function CheckInLayout() {
  return (
    <Stack
      screenOptions={{
        headerStyle: { backgroundColor: colors.canvas },
        headerTintColor: colors.accent,
        headerTitleStyle: { fontFamily: fonts.display },
        headerShadowVisible: false,
      }}
    >
      <Stack.Screen name="index" options={{ title: "Walking check-ins" }} />
      <Stack.Screen name="record" options={{ title: "Record a check-in" }} />
      <Stack.Screen name="[id]" options={{ title: "Your comparison" }} />
    </Stack>
  );
}
