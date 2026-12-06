import { BlurTargetView, BlurView } from "expo-blur";
import { GlassView, isGlassEffectAPIAvailable, isLiquidGlassAvailable } from "expo-glass-effect";
import { LinearGradient } from "expo-linear-gradient";
import { createContext, useContext, useEffect, useRef, useState } from "react";
import type { ReactNode, RefObject, ComponentRef } from "react";
import { AccessibilityInfo, Platform, StyleSheet, View, useWindowDimensions } from "react-native";
import type { StyleProp, ViewProps, ViewStyle } from "react-native";
import { useSafeAreaInsets } from "react-native-safe-area-context";
import Svg, { Circle, Defs, RadialGradient, Rect, Stop } from "react-native-svg";
import { colors, radius, shadow } from "../theme/tokens";

const MaterialContext = createContext({ reduceTransparency: true });
const BlurTarget = createContext<RefObject<ComponentRef<typeof View> | null> | undefined>(undefined);

export function MaterialProvider({ children }: { children: ReactNode }) {
  const [reduceTransparency, setReduceTransparency] = useState(true);
  useEffect(() => {
    if (Platform.OS === "web") {
      const preference = window.matchMedia("(prefers-reduced-transparency: reduce)");
      const update = () => setReduceTransparency(preference.matches);
      update();
      preference.addEventListener("change", update);
      return () => preference.removeEventListener("change", update);
    }
    let mounted = true;
    AccessibilityInfo.isReduceTransparencyEnabled().then((value) => { if (mounted) setReduceTransparency(value); }).catch(() => {});
    const sub = AccessibilityInfo.addEventListener("reduceTransparencyChanged", setReduceTransparency);
    return () => { mounted = false; sub.remove(); };
  }, []);
  return <MaterialContext.Provider value={{ reduceTransparency }}>{children}</MaterialContext.Provider>;
}

export function Atmosphere({ mood = "sage" }: { mood?: "sage" | "fern" | "sand" }) {
  const { reduceTransparency } = useContext(MaterialContext);
  if (reduceTransparency) return <View style={[StyleSheet.absoluteFill, { backgroundColor: colors.canvas }]} />;
  const wash = mood === "sand" ? "#E5D6BA" : mood === "fern" ? "#CED8C1" : "#D9DFC8";
  return (
    <View style={StyleSheet.absoluteFill} pointerEvents="none" accessibilityElementsHidden importantForAccessibility="no-hide-descendants">
      <LinearGradient colors={[colors.canvas, "#F5F1E7", "#EEE8DA"]} style={StyleSheet.absoluteFill} />
      <Svg width="100%" height="100%" viewBox="0 0 400 900" preserveAspectRatio="xMidYMid slice">
        <Defs>
          <RadialGradient id="mist"><Stop stopColor={wash} stopOpacity="0.35" /><Stop offset="1" stopColor={wash} stopOpacity="0" /></RadialGradient>
          <RadialGradient id="sage"><Stop stopColor="#D9DEC9" stopOpacity="0.22" /><Stop offset="1" stopColor="#D9DEC9" stopOpacity="0" /></RadialGradient>
          <RadialGradient id="warmth"><Stop stopColor="#E4D5B8" stopOpacity="0.25" /><Stop offset="1" stopColor="#E4D5B8" stopOpacity="0" /></RadialGradient>
        </Defs>
        <Circle cx="40" cy="70" r="330" fill="url(#mist)" />
        <Circle cx="400" cy="440" r="320" fill="url(#sage)" />
        <Circle cx="15" cy="840" r="300" fill="url(#warmth)" />
        <Rect width="400" height="900" fill="#FFFFFF" opacity="0.12" />
      </Svg>
    </View>
  );
}

/** One static blur target per screen; scrolling lists don't each allocate a blur texture. */
export function Screen({ children, mood, tabs = true }: { children: ReactNode; mood?: "sage" | "fern" | "sand"; tabs?: boolean }) {
  const target = useRef<ComponentRef<typeof View>>(null);
  const insets = useSafeAreaInsets();
  const { fontScale } = useWindowDimensions();
  return (
    <BlurTarget.Provider value={target}>
      <View style={[styles.screen, { paddingBottom: tabs ? insets.bottom + Math.max(84, Math.ceil(64 * fontScale + 20)) : insets.bottom }]}>
        <BlurTargetView ref={target} style={StyleSheet.absoluteFill} pointerEvents="none">
          <Atmosphere mood={mood} />
        </BlurTargetView>
        {children}
      </View>
    </BlurTarget.Provider>
  );
}

/** Warm glass for controls; cream sheets for reading. No nested native glass. */
export function GlassSurface({ children, style, material = "sheet", ...props }: ViewProps & {
  style?: StyleProp<ViewStyle>; material?: "sheet" | "control";
}) {
  const { reduceTransparency } = useContext(MaterialContext);
  const blurTarget = useContext(BlurTarget);
  const corner = StyleSheet.flatten(style)?.borderRadius ?? radius;
  const native = !reduceTransparency && material === "control" && Platform.OS === "ios"
    && isGlassEffectAPIAvailable() && isLiquidGlassAvailable();
  return (
    <View {...props} style={[styles.shell, style]}>
      <View pointerEvents="none" style={[StyleSheet.absoluteFill, { borderRadius: corner, overflow: "hidden", ...(Platform.OS === "web" ? { zIndex: -1 } : {}) }]}>
        {reduceTransparency ? <View style={[StyleSheet.absoluteFill, { backgroundColor: colors.surface }]} /> : native ? (
          <GlassView style={StyleSheet.absoluteFill} glassEffectStyle="regular" colorScheme="light" tintColor={colors.surface} />
        ) : material === "control" ? (
          <BlurView style={StyleSheet.absoluteFill} tint="light" intensity={35} blurTarget={blurTarget}
            blurMethod={blurTarget ? "dimezisBlurViewSdk31Plus" : "none"} />
        ) : null}
        {!reduceTransparency && !native ? <LinearGradient
          colors={material === "control" ? ["rgba(251,248,241,0.9)", "rgba(239,235,222,0.88)"] : [colors.surface, "#F7F3E9"]}
          start={{ x: 0, y: 0 }} end={{ x: 1, y: 1 }} style={StyleSheet.absoluteFill}
        /> : null}
      </View>
      {children}
    </View>
  );
}
const styles = StyleSheet.create({
  screen: { flex: 1, backgroundColor: colors.canvas },
  shell: { borderRadius: radius, borderWidth: 1, borderColor: colors.hairline, ...shadow, ...(Platform.OS === "web" ? { zIndex: 0 } : {}) },
});
