import { Image, StyleSheet, View, useColorScheme } from "react-native";
import { colors } from "../theme/tokens";

export function BenchmarkSplash() {
  const dark = useColorScheme() === "dark";
  const mark = dark ? require("../../assets/images/splash-icon-dark.png") : require("../../assets/images/splash-icon.png");
  return (
    <View style={[styles.splash, dark && styles.darkSplash]}>
      <Image source={mark} style={styles.icon} resizeMode="contain"
        accessible accessibilityLabel="Loading Benchmark" accessibilityIgnoresInvertColors />
    </View>
  );
}

const styles = StyleSheet.create({
  splash: { flex: 1, alignItems: "center", justifyContent: "center", backgroundColor: colors.canvas },
  darkSplash: { backgroundColor: "#142C23" },
  icon: { width: 128, height: 128 },
});
