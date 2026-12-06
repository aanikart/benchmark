import { Image, StyleSheet, View } from "react-native";
import { colors, fonts, space } from "../theme/tokens";
import { AppText } from "./Typography";

const icon = require("../../assets/images/splash-icon.png");

export function BenchmarkTitle() {
  return (
    <View style={styles.title}>
      <Image source={icon} style={styles.smallIcon} resizeMode="contain"
        accessible={false} importantForAccessibility="no" accessibilityIgnoresInvertColors />
      <AppText accessibilityRole="header" numberOfLines={1} style={styles.name}>Benchmark</AppText>
    </View>
  );
}

const styles = StyleSheet.create({
  title: { flexDirection: "row", alignItems: "center", gap: space.sm },
  smallIcon: { width: 34, height: 34 },
  name: { fontFamily: fonts.display, fontSize: 24, color: colors.text, flexShrink: 1 },
});
