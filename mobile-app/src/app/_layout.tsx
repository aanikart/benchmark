import NetInfo from "@react-native-community/netinfo";
import { QueryClient, QueryClientProvider, focusManager, onlineManager } from "@tanstack/react-query";
import { Stack } from "expo-router";
import { StatusBar } from "expo-status-bar";
import { useFonts } from "expo-font";
import * as SplashScreen from "expo-splash-screen";
import { useEffect, useState } from "react";
import { AppState, Platform } from "react-native";
import { PlannerProvider } from "../features/planner/PlannerContext";
import { colors, fonts } from "../theme/tokens";
import { MaterialProvider } from "../components/Glass";

void SplashScreen.preventAutoHideAsync();

export default function RootLayout() {
  const [mounted, setMounted] = useState(false);
  useEffect(() => setMounted(true), []);
  const [client] = useState(() => new QueryClient());
  const [fontsReady, fontError] = useFonts({
    [fonts.display]: require("../../assets/fonts/Lora.ttf"),
    [fonts.body]: require("../../assets/fonts/SourceSans3-Regular.otf"),
    [fonts.strong]: require("../../assets/fonts/SourceSans3-Semibold.otf"),
  });
  useEffect(() => { if (fontsReady || fontError) void SplashScreen.hideAsync(); }, [fontsReady, fontError]);

  // Connect Query's focus and online managers once; remove listeners on cleanup.
  useEffect(() => {
    const sub = AppState.addEventListener("change", (s) => focusManager.setFocused(s === "active"));
    const unsubscribeNet = NetInfo.addEventListener((s) => onlineManager.setOnline(s.isConnected !== false));
    return () => {
      sub.remove();
      unsubscribeNet();
    };
  }, []);

  // Expo's server considers bundled fonts ready before the browser has loaded them.
  // Keep the first web render identical on both sides of hydration.
  if (Platform.OS === "web" && !mounted) return null;
  if (!fontsReady && !fontError) return null;
  return (
    <MaterialProvider>
    <QueryClientProvider client={client}>
      <PlannerProvider>
        <StatusBar style="dark" />
        <Stack
          screenOptions={{
            headerShown: false,
            headerStyle: { backgroundColor: colors.canvas },
            headerShadowVisible: false,
            headerTintColor: colors.accent,
            headerTitleStyle: { fontFamily: fonts.display, fontSize: 24, color: colors.text },
            contentStyle: { backgroundColor: colors.canvas },
          }}
        >
          <Stack.Screen name="(tabs)" />
          <Stack.Screen name="places/[id]" options={{ headerShown: true, presentation: "modal", title: "About this place" }} />
          <Stack.Screen name="modals/save" options={{ headerShown: true, presentation: "modal", title: "Save walk" }} />
        </Stack>
      </PlannerProvider>
    </QueryClientProvider>
    </MaterialProvider>
  );
}
