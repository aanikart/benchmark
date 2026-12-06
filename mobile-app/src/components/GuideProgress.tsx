import { useEffect, useRef, useState } from "react";
import { AccessibilityInfo, Animated, Easing, StyleSheet, View } from "react-native";
import { colors } from "../theme/tokens";

export function useReducedMotion() {
  const [reduced, setReduced] = useState(true);
  useEffect(() => {
    let active = true;
    const sub = AccessibilityInfo.addEventListener("reduceMotionChanged", setReduced);
    AccessibilityInfo.isReduceMotionEnabled().then((value) => {
      if (active) setReduced(value);
    }).catch(() => {});
    return () => { active = false; sub?.remove(); };
  }, []);
  return reduced;
}

export function GuideProgress({ completed, total, reduced }: { completed: number; total: number; reduced: boolean }) {
  const fraction = total ? Math.min(1, Math.max(0, completed / total)) : 0;
  const [progress] = useState(() => new Animated.Value(fraction));
  const last = useRef(fraction);
  useEffect(() => {
    if (reduced || last.current === fraction) {
      progress.setValue(fraction);
    } else {
      Animated.timing(progress, { toValue: fraction, duration: 260, easing: Easing.out(Easing.cubic), useNativeDriver: false }).start();
    }
    last.current = fraction;
    return () => progress.stopAnimation();
  }, [fraction, progress, reduced]);
  return <View accessibilityRole="progressbar" accessibilityLabel="Manual guide progress"
    aria-valuemin={0} aria-valuemax={total} aria-valuenow={completed}
    aria-valuetext={`${completed} of ${total} guide steps complete`}
    style={styles.track}>
    <Animated.View style={[styles.fill, { width: progress.interpolate({ inputRange: [0, 1], outputRange: ["0%", "100%"] }) }]} />
  </View>;
}

const styles = StyleSheet.create({
  track: { height: 7, backgroundColor: colors.accentSoft, borderRadius: 4, overflow: "hidden" },
  fill: { backgroundColor: colors.accentDark, height: "100%", borderRadius: 4 },
});
