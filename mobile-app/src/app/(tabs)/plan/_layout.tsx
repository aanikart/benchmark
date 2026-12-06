import { Stack } from "expo-router";
import { BenchmarkTitle } from "../../../components/BenchmarkBrand";
import { colors, fonts } from "../../../theme/tokens";

export default function PlanLayout() {
  return (
    <Stack
      screenOptions={{
        headerStyle: { backgroundColor: colors.canvas },
        headerShadowVisible: false,
        headerTintColor: colors.accent,
        headerTitleStyle: {
          fontFamily: fonts.display,
          fontSize: 24,
          color: colors.text,
        },
        headerBackButtonDisplayMode: "minimal",
        contentStyle: { backgroundColor: colors.canvas },
      }}
    >
      <Stack.Screen name="index" options={{ title: "Benchmark", headerTitle: BenchmarkTitle }} />
      <Stack.Screen name="benches" options={{ title: "Bench finder" }} />
      <Stack.Screen name="start" options={{ title: "Starting point" }} />
      <Stack.Screen name="destination" options={{ title: "Destination" }} />
      <Stack.Screen
        name="preferences"
        options={{ title: "Rest preferences" }}
      />
      <Stack.Screen name="help" options={{ title: "How it works" }} />
      <Stack.Screen name="compare" options={{ title: "Ways there" }} />
      <Stack.Screen name="steps" options={{ title: "Step by step" }} />
    </Stack>
  );
}
