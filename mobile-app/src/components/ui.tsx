import { Ionicons, MaterialCommunityIcons } from "@expo/vector-icons";
import type { ComponentProps, ReactNode } from "react";
import { Pressable, StyleSheet, Switch, View } from "react-native";
import { AppText as Text } from "./Typography";
import type { StyleProp, ViewStyle } from "react-native";
import { LIMIT_MAX_MILES, LIMIT_MIN_MILES, LIMIT_STEP_MILES, FT_PER_MILE, fmtLimit, speakableDistances, stepLimitFt, limitHelper } from "../services/units";
import { colors, fonts, minTarget, radius, shadow, space, tones, type } from "../theme/tokens";
import type { Tone } from "../theme/tokens";
import { GlassSurface } from "./Glass";
import { LinearGradient } from "expo-linear-gradient";

export type IonName = ComponentProps<typeof Ionicons>["name"];
export type McName = ComponentProps<typeof MaterialCommunityIcons>["name"];

/** Decorative icon: hidden from screen readers (the adjacent text carries the meaning). */
export function Icon({ name, size = 20, color = colors.text }: { name: IonName; size?: number; color?: string }) {
  return <Ionicons name={name} size={size} color={color} aria-hidden accessibilityElementsHidden importantForAccessibility="no" />;
}

export function IconTile({
  name, size = 44, tone = "soft", palette,
}: { name: McName; size?: number; tone?: "soft" | "solid" | "muted"; palette?: Tone }) {
  const p = palette ? tones[palette] : null;
  const bg = tone === "solid" ? (p ? p.fg : colors.accent) : tone === "muted" ? colors.surfaceTint : (p?.bg ?? colors.accentSoft);
  const fg = tone === "solid" ? colors.onAccent : tone === "muted" ? colors.secondary : (p?.fg ?? colors.accentDark);
  return (
    <View
      style={{ width: size, height: size, borderRadius: size * 0.3, backgroundColor: bg, alignItems: "center", justifyContent: "center" }}
      aria-hidden
      accessibilityElementsHidden
      importantForAccessibility="no-hide-descendants"
    >
      <MaterialCommunityIcons name={name} size={size * 0.55} color={fg} />
    </View>
  );
}

export function Card({
  children, style, selected,
}: { children: ReactNode; style?: StyleProp<ViewStyle>; selected?: boolean }) {
  return <GlassSurface style={[styles.card, selected && styles.cardSelected, style]}>{children}</GlassSurface>;
}
/** Kept for screens that still say Box. */
export const Box = Card;

export function PageIntro({ title, note }: { title: string; note?: string }) {
  return <View style={{ gap: 4, paddingVertical: space.md }}>
    <Text accessibilityRole="header" style={{ fontSize: type.title, color: colors.text }}>{title}</Text>
    {note ? <Text style={{ fontSize: type.support, color: colors.secondary }}>{note}</Text> : null}
  </View>;
}

/** Numbered step header: "1  Start from". */
export function StepHeader({ n, title, detail }: { n?: number; title: string; detail?: string }) {
  return (
    <View style={styles.stepHeader}>
      {n !== undefined ? (
        <View style={styles.stepNum} accessibilityElementsHidden importantForAccessibility="no-hide-descendants">
          <Text style={styles.stepNumText}>{n}</Text>
        </View>
      ) : null}
      <View style={{ flex: 1 }}>
        <Text accessibilityRole="header" style={styles.stepTitle}>{title}</Text>
        {detail ? <Text style={styles.stepDetail}>{detail}</Text> : null}
      </View>
    </View>
  );
}

export function SectionLabel({ children }: { children: string }) {
  return <Text accessibilityRole="header" style={styles.sectionLabel}>{children}</Text>;
}

export function PrimaryButton({
  label, onPress, disabled, hint, busy, icon,
}: { label: string; onPress: () => void; disabled?: boolean; hint?: string; busy?: boolean; icon?: IonName }) {
  const off = !!disabled || !!busy;
  return (
    <Pressable
      accessibilityRole="button"
      accessibilityLabel={label}
      accessibilityState={{ disabled: off, busy: !!busy }}
      accessibilityHint={hint}
      disabled={off}
      onPress={onPress}
      style={({ pressed }) => [styles.primary, off && styles.primaryDisabled, pressed && { backgroundColor: colors.accentDark }]}
    >
      {!off ? <LinearGradient pointerEvents="none" colors={[colors.accent, colors.accentDark]} start={{ x: 0, y: 0 }} end={{ x: 1, y: 1 }} style={[StyleSheet.absoluteFill, { borderRadius: 22 }]} /> : null}
      <Text style={[styles.primaryText, off && styles.primaryTextDisabled]}>{label}</Text>
      {icon ? <Icon name={icon} size={20} color={off ? colors.secondary : colors.onAccent} /> : null}
    </Pressable>
  );
}

export function SecondaryButton({
  label, onPress, accessibilityLabel, disabled, icon, tone = "accent",
}: {
  label: string;
  onPress: () => void;
  accessibilityLabel?: string;
  disabled?: boolean;
  icon?: IonName;
  tone?: "accent" | "danger";
}) {
  const fg = disabled ? colors.disabled : tone === "danger" ? "#9A2B1F" : colors.accent;
  return (
    <Pressable
      accessibilityRole="button"
      accessibilityLabel={accessibilityLabel ?? label}
      accessibilityState={{ disabled: !!disabled }}
      disabled={disabled}
      onPress={onPress}
      hitSlop={6}
      style={({ pressed }) => [styles.secondary, { borderColor: fg }, pressed && { backgroundColor: colors.accentSoft }]}
    >
      {icon ? <Icon name={icon} size={18} color={fg} /> : null}
      <Text style={[styles.secondaryText, { color: fg }]}>{label}</Text>
    </Pressable>
  );
}

/** Low-emphasis inline action ("Edit", "Change"). Still a 48pt target. */
export function TextButton({
  label, onPress, accessibilityLabel, icon, disabled,
}: { label: string; onPress: () => void; accessibilityLabel?: string; icon?: IonName; disabled?: boolean }) {
  return (
    <Pressable
      accessibilityRole="button"
      accessibilityLabel={accessibilityLabel ?? label}
      accessibilityState={{ disabled: !!disabled }}
      disabled={disabled}
      onPress={onPress}
      hitSlop={8}
      style={({ pressed }) => [styles.textBtn, pressed && { opacity: 0.6 }]}
    >
      <Text style={[styles.textBtnText, disabled && { color: colors.disabled }]}>{label}</Text>
      {icon ? <Icon name={icon} size={16} color={disabled ? colors.disabled : colors.accent} /> : null}
    </Pressable>
  );
}

export function StatusBadge({ fits, size = "md" }: { fits: boolean; size?: "md" | "lg" }) {
  return (
    <View
      style={[styles.badge, fits ? styles.badgeFits : styles.badgeOver, size === "lg" && { paddingVertical: 6, paddingHorizontal: 12 }]}
      accessible
      accessibilityLabel={fits ? "Every stretch fits your pause distance" : "One stretch is longer than your pause distance"}
    >
      <Icon name={fits ? "checkmark-circle" : "alert-circle"} size={16} color={fits ? colors.onAccent : colors.text} />
      <Text style={[styles.badgeText, { color: fits ? colors.onAccent : colors.text }]}>{fits ? "Distance fits" : "Long stretch"}</Text>
    </View>
  );
}

/** Small rounded fact: "1 rest stop", "+0.02 mi". */
export function Chip({ icon, label, tone = "neutral" }: { icon?: IonName; label: string; tone?: "neutral" | "accent" | "caution" }) {
  const bg = tone === "accent" ? colors.accentSoft : tone === "caution" ? colors.cautionBg : colors.surfaceTint;
  const fg = tone === "accent" ? colors.accentDark : tone === "caution" ? colors.cautionText : colors.secondary;
  return (
    <View style={[styles.chip, { backgroundColor: bg }]}>
      {icon ? <Icon name={icon} size={15} color={fg} /> : null}
      <Text style={[styles.chipText, { color: fg }]}>{label}</Text>
    </View>
  );
}

/** Big number with a small label above it. */
export function StatTile({
  label, value, tone = "neutral", a11y,
}: { label: string; value: string; tone?: "neutral" | "caution" | "accent"; a11y?: string }) {
  const bg = tone === "caution" ? colors.cautionBg : tone === "accent" ? colors.accentSoft : colors.surfaceTint;
  const fg = tone === "caution" ? colors.cautionText : tone === "accent" ? colors.accentDark : colors.text;
  return (
    <View style={[styles.stat, { backgroundColor: bg }]} accessible accessibilityLabel={a11y ?? `${label}: ${value}`}>
      <Text style={[styles.statLabel, { color: fg }]}>{label}</Text>
      <Text style={[styles.statValue, { color: fg }]}>{value}</Text>
    </View>
  );
}

/** Amber notice: uncertainty or a recoverable problem. Text plus icon, never color alone. */
export function Notice({ children, action, icon = "alert-circle" }: { children: ReactNode; action?: ReactNode; icon?: IonName }) {
  return (
    <View style={styles.notice} accessibilityRole="alert">
      <Icon name={icon} size={20} color={colors.cautionText} />
      <View style={{ flex: 1, gap: space.sm }}>
        <Text style={styles.noticeText}>{children}</Text>
        {action ? <View style={{ alignItems: "flex-start" }}>{action}</View> : null}
      </View>
    </View>
  );
}

export function ToggleRow({
  label, value, onValueChange, detail,
}: { label: string; value: boolean; onValueChange: (v: boolean) => void; detail?: string }) {
  return (
    <View style={styles.toggleRow}>
      <View style={{ flex: 1, gap: 2 }}>
        <Text style={styles.toggleLabel}>{label}</Text>
        {detail ? <Text style={styles.toggleDetail}>{detail}</Text> : null}
      </View>
      <Switch accessibilityLabel={label} value={value} onValueChange={onValueChange} trackColor={{ true: colors.accent }} />
    </View>
  );
}

export function LimitStepper({
  valueFt, onChange, showHelper = true,
}: { valueFt: number; onChange: (ft: number) => void; showHelper?: boolean }) {
  const shownMiles = valueFt / FT_PER_MILE;
  const canDec = shownMiles > LIMIT_MIN_MILES;
  const canInc = shownMiles < LIMIT_MAX_MILES;
  const btn = (icon: IonName, label: string, enabled: boolean, direction: -1 | 1) => (
    <Pressable
      accessibilityRole="button"
      accessibilityLabel={label}
      accessibilityState={{ disabled: !enabled }}
      disabled={!enabled}
      onPress={() => onChange(stepLimitFt(valueFt, direction))}
      style={({ pressed }) => [styles.stepBtn, !enabled && styles.stepBtnOff, pressed && { backgroundColor: colors.accentDark }]}
    >
      <Icon name={icon} size={26} color={enabled ? colors.onAccent : colors.disabled} />
    </Pressable>
  );
  return (
    <View style={styles.stepper}>
      {btn("remove", `Decrease by ${LIMIT_STEP_MILES} miles`, canDec, -1)}
      <View style={{ flex: 1, alignItems: "center" }}>
        <Text style={styles.stepValue} accessibilityLiveRegion="polite" accessibilityLabel={`${speakableDistances(fmtLimit(valueFt))}. ${speakableDistances(limitHelper(valueFt))}`}>
          {fmtLimit(valueFt)}
        </Text>
        {showHelper ? <Text style={styles.stepHelper}>{limitHelper(valueFt)}</Text> : null}
      </View>
      {btn("add", `Increase by ${LIMIT_STEP_MILES} miles`, canInc, 1)}
    </View>
  );
}

export function Divider() {
  return <View style={styles.divider} />;
}

export function Attribution({ lines }: { lines: readonly string[] }) {
  return <Text style={styles.attribution}>{lines.join("\n")}</Text>;
}

const styles = StyleSheet.create({
  card: { borderRadius: radius, padding: space.lg + 2 },
  cardSelected: { borderColor: colors.accent, borderWidth: 2 },
  stepHeader: { flexDirection: "row", alignItems: "center", gap: space.md, marginTop: space.xl, marginBottom: space.md },
  stepNum: { width: 32, height: 32, borderRadius: 10, backgroundColor: colors.sun, alignItems: "center", justifyContent: "center", transform: [{ rotate: "-4deg" }] },
  stepNumText: { color: colors.text, fontWeight: "900", fontSize: 16 },
  stepTitle: { fontSize: type.cardTitle, fontWeight: "700", color: colors.text },
  stepDetail: { fontSize: type.support, color: colors.secondary, marginTop: 1 },
  sectionLabel: {
    fontSize: type.caption, fontWeight: "700", letterSpacing: 1, color: colors.secondary,
    marginTop: space.xl, marginBottom: space.sm,
  },
  primary: {
    minHeight: 58, borderRadius: 22, backgroundColor: colors.accent, alignItems: "center", justifyContent: "center",
    flexDirection: "row", gap: space.sm, paddingHorizontal: space.lg, paddingVertical: space.md,
  },
  primaryDisabled: { backgroundColor: colors.accentSoft },
  primaryText: { flex: 1, color: colors.onAccent, fontSize: type.body, fontWeight: "700", textAlign: "center", paddingHorizontal: 4 },
  primaryTextDisabled: { color: colors.secondary },
  secondary: {
    minHeight: minTarget, flexDirection: "row", gap: 6, justifyContent: "center", alignItems: "center",
    paddingHorizontal: space.lg, paddingVertical: 8, borderWidth: 1, borderRadius: 20, backgroundColor: colors.surface,
  },
  secondaryText: { flexShrink: 1, fontSize: type.support, fontWeight: "700", textAlign: "center", paddingHorizontal: 2 },
  textBtn: { minHeight: minTarget, minWidth: minTarget, flexDirection: "row", alignItems: "center", justifyContent: "center", gap: 2, paddingHorizontal: space.xs },
  textBtnText: { color: colors.accent, fontSize: type.support, fontWeight: "700" },
  badge: { flexDirection: "row", alignItems: "center", gap: 4, borderRadius: 999, paddingHorizontal: 10, paddingVertical: 4 },
  badgeFits: { backgroundColor: colors.accent },
  badgeOver: { backgroundColor: colors.cautionStrong },
  badgeText: { fontSize: type.support, fontWeight: "800" },
  chip: { flexDirection: "row", alignItems: "center", gap: 5, borderRadius: 999, paddingHorizontal: 10, paddingVertical: 5 },
  chipText: { fontSize: type.caption + 1, fontWeight: "600" },
  stat: { flex: 1, minWidth: 130, borderRadius: 14, paddingHorizontal: space.md, paddingVertical: space.md, gap: 2 },
  statLabel: { fontSize: type.caption, fontWeight: "700" },
  statValue: { fontFamily: fonts.strong, fontSize: 26, fontVariant: ["tabular-nums"] },
  notice: { flexDirection: "row", gap: space.sm, backgroundColor: colors.cautionBg, borderRadius: 14, padding: space.md },
  noticeText: { fontSize: type.support, color: colors.cautionText, lineHeight: 21 },
  toggleRow: { flexDirection: "row", alignItems: "center", gap: space.md, minHeight: 56 },
  toggleLabel: { fontSize: type.body, color: colors.text, fontWeight: "600" },
  toggleDetail: { fontSize: type.support, color: colors.secondary },
  stepper: { flexDirection: "row", alignItems: "center", gap: space.md },
  stepBtn: { width: 56, height: 56, borderRadius: 28, backgroundColor: colors.accent, alignItems: "center", justifyContent: "center" },
  stepBtnOff: { backgroundColor: colors.surfaceTint },
  stepValue: { fontFamily: fonts.strong, fontSize: type.hero, fontVariant: ["tabular-nums"], color: colors.text },
  stepHelper: { fontSize: type.support, color: colors.secondary, marginTop: 2, textAlign: "center" },
  divider: { height: 1, backgroundColor: colors.hairline, marginVertical: space.md },
  attribution: { fontSize: 12, color: colors.secondary, textAlign: "center", marginTop: space.lg, lineHeight: 17 },
});
