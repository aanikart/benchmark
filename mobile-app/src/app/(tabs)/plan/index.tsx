import { fmtLimit, fmtMph } from "../../../services/units";
import { useQuery } from "@tanstack/react-query";
import { useRouter } from "expo-router";
import { Image, Pressable, ScrollView, StyleSheet, View, useWindowDimensions } from "react-native";
import { Screen } from "../../../components/Glass";
import { AppText as Text } from "../../../components/Typography";
import { Card, Icon, Notice, PrimaryButton, SecondaryButton, TextButton } from "../../../components/ui";
import type { IonName } from "../../../components/ui";
import { WalkWelcome } from "../../../components/WalkWelcome";
import { WalkGuide } from "../../../components/WalkGuide";
import { usePlanner } from "../../../features/planner/PlannerContext";
import { OWNER, useCatalog } from "../../../features/planner/queries";
import { destinationLabel, placeLabel } from "../../../features/planner/viewModel";
import { listOutings } from "../../../services/localStore";
import { newRequestId } from "../../../services/outingApi";
import { formatSourceDate } from "../../../../shared/sourceDates";
import { colors, fonts, minTarget, space, type } from "../../../theme/tokens";

export default function PlanHome() {
  const router = useRouter();
  const { width, fontScale } = useWindowDimensions();
  const { state, dispatch, preferenceStorageIssue } = usePlanner();
  const { catalog, placesById, placeContext, serviceIssue, refetch, isRefetching } = useCatalog();
  const saved = useQuery({ queryKey: ["saved", OWNER], queryFn: listOutings });
  const recent = saved.data?.find((r) => r.snapshot);
  const origin = state.originId ? placesById.get(state.originId) : undefined;
  const destination = state.destinationId ? placesById.get(state.destinationId) : undefined;
  const needsOrigin = !origin;
  const needsDestination = !destination || destination.id === origin?.id;
  const estimate = state.timePreference;
  const restSummary = estimate ? `About ${estimate.minutes} min · ${fmtLimit(state.limitFt)}` : `${fmtLimit(state.limitFt)} between rests`;
  const details = [
    state.requireBackrest ? "Backrests required" : null,
    state.requireArmrests ? "Armrests required" : null,
    state.allowPicnicTables ? "Picnic tables included" : null,
    estimate ? `Assumed ${fmtMph(estimate.feetPerMinute)} mph` : null,
  ].filter(Boolean).join(" · ");
  const destName = destinationLabel(destination, state.destinationVia, destination && placeContext.get(destination.id));
  const artWidth = fontScale > 1.4 || width < 355 ? 0 : Math.min(158, Math.floor(width * 0.29));
  return (
    <Screen mood="sage">
      <ScrollView contentContainerStyle={styles.content}>
        <View style={styles.hero}>
          <View style={styles.heroText}>
            <View style={styles.location}>
              <Icon name="location-outline" size={15} color="#dbe5ca" />
              <Text style={styles.area}>Stanford campus</Text>
            </View>
            <Text accessibilityRole="header" style={styles.heading}>Walk with room to rest.</Text>
            <Pressable accessibilityRole="button" accessibilityLabel="Find a bench"
              onPress={() => router.push("/plan/benches")}
              style={({ pressed }) => [styles.benchButton, pressed && { backgroundColor: "#d8e1bf" }]}>
              <Text style={styles.benchLabel}>Find a bench</Text>
              <Icon name="arrow-forward" size={18} color="#264a38" />
            </Pressable>
          </View>
          {artWidth > 0 ? <Image accessible={false} accessibilityIgnoresInvertColors
            importantForAccessibility="no" source={require("../../../../assets/images/campus-bench.png")}
            resizeMode="contain" style={{ width: artWidth, height: artWidth * 200 / 184 }} /> : null}
        </View>
        <View style={styles.sectionHead}>
          <Text accessibilityRole="header" style={styles.sectionTitle}>Plan a walk</Text>
          <WalkWelcome />
        </View>
        <View style={styles.form}>
          <Field label="Starting point" value={origin ? placeLabel(origin) : "Choose a place"}
            icon="navigate-circle-outline" onPress={() => router.push("/plan/start")} />
          <Field label="Destination" value={destination ? destName : "Choose where to go"}
            icon="flag-outline" onPress={() => router.push("/plan/destination")} />
          <Field label="Rest preferences" value={restSummary} detail={details} last
            icon="options-outline" onPress={() => router.push("/plan/preferences")} />
          <View style={styles.formAction}>
            <PrimaryButton
              label={needsOrigin ? "Choose starting point" : needsDestination ? "Choose destination" : "Find a route"}
              icon={needsOrigin || needsDestination ? "arrow-forward" : "footsteps-outline"}
              onPress={() => {
                if (needsOrigin) router.push("/plan/start");
                else if (needsDestination) router.push("/plan/destination");
                else {
                  dispatch({ type: "submit", requestId: newRequestId() });
                  router.push("/plan/compare");
                }
              }}
            />
          </View>
        </View>
        {preferenceStorageIssue ? <Notice>{preferenceStorageIssue}</Notice> : null}
        <WalkGuide />
        {serviceIssue ? (
          <Notice action={<SecondaryButton label={isRefetching ? "Retrying…" : "Retry connection"}
            disabled={isRefetching} onPress={() => refetch()} />}>
            {serviceIssue} {catalog ? `Places downloaded ${formatSourceDate(catalog.fetchedAt.slice(0, 10))}. ` : ""}
            Routes can use the downloaded campus paths.
          </Notice>
        ) : null}
        {recent ? (
          <Card style={{ gap: space.sm }}>
            <Text style={styles.eyebrow}>Recent saved plan</Text>
            <Text accessibilityRole="header" style={styles.recent}>{recent.name}</Text>
            <SecondaryButton label="Open saved plan" icon="bookmark-outline" onPress={() =>
              router.push({ pathname: "/saved/[id]", params: { id: recent.id } })} />
            <TextButton label="Plan again" icon="refresh" onPress={() =>
              router.push({ pathname: "/saved/[id]", params: { id: recent.id, repeat: "yes" } })} />
          </Card>
        ) : null}
        <Text style={styles.foot}>© OpenStreetMap contributors. Mapped seating and access are unconfirmed.</Text>
      </ScrollView>
    </Screen>
  );
}

function Field({ label, value, detail, icon, onPress, last }: {
  label: string; value: string; detail?: string; icon: IonName; onPress: () => void; last?: boolean;
}) {
  return (
    <Pressable accessibilityRole="button"
      accessibilityLabel={`${label}: ${value}${detail ? `. ${detail}` : ""}. Change`}
      onPress={onPress} style={({ pressed }) => [styles.field, !last && styles.divider, pressed && { backgroundColor: colors.accentSoft }]}>
      <View style={styles.fieldIcon}><Icon name={icon} size={22} color={colors.accentDark} /></View>
      <View style={{ flex: 1, minWidth: 0 }}>
        <Text style={styles.label}>{label}</Text>
        <Text style={styles.value}>{value}</Text>
        {detail ? <Text style={styles.foot}>{detail}</Text> : null}
      </View>
      <Icon name="chevron-forward" size={16} color={colors.secondary} />
    </Pressable>
  );
}

const styles = StyleSheet.create({
  content: { padding: space.lg, gap: space.md, maxWidth: 720, width: "100%", alignSelf: "center", paddingBottom: space.xxl },
  hero: { backgroundColor: "#294c39", borderRadius: 23, padding: space.lg, paddingLeft: space.xl, flexDirection: "row", alignItems: "center", gap: space.sm, minHeight: 172 },
  heroText: { flex: 1, minWidth: 0, alignItems: "flex-start", gap: space.sm },
  location: { flexDirection: "row", alignItems: "center", gap: 4, maxWidth: "100%" },
  area: { fontSize: type.caption, fontFamily: fonts.strong, color: "#dbe5ca", flexShrink: 1 },
  heading: { fontSize: type.hero + 1, color: colors.onAccent },
  benchButton: { minHeight: minTarget, maxWidth: "100%", backgroundColor: "#edf0dc", flexDirection: "row", gap: space.sm, alignItems: "center", borderRadius: 14, paddingVertical: 8, paddingHorizontal: space.md, marginTop: 2 },
  benchLabel: { fontSize: type.support, color: "#264a38", fontFamily: fonts.strong, flexShrink: 1 },
  sectionHead: { flexDirection: "row", justifyContent: "space-between", alignItems: "center", gap: space.sm, flexWrap: "wrap", marginBottom: -space.sm },
  sectionTitle: { fontSize: type.title, color: colors.text },
  form: { backgroundColor: colors.surface, borderRadius: 20, borderWidth: 1, borderColor: colors.hairline, overflow: "hidden" },
  field: { flexDirection: "row", alignItems: "center", gap: space.md, paddingHorizontal: space.lg, paddingVertical: space.sm, minHeight: 64 },
  divider: { borderBottomWidth: 1, borderColor: colors.hairline },
  fieldIcon: { width: 38, height: 38, alignItems: "center", justifyContent: "center", borderRadius: 12, backgroundColor: colors.accentSoft },
  label: { fontSize: type.caption, color: colors.secondary },
  value: { fontSize: type.body, color: colors.text, fontFamily: fonts.strong },
  formAction: { paddingHorizontal: space.md, paddingBottom: space.md, paddingTop: space.xs },
  eyebrow: { fontSize: type.support, color: colors.accentDark, fontFamily: fonts.strong },
  recent: { fontSize: type.cardTitle, color: colors.text },
  foot: { fontSize: type.caption, color: colors.secondary },
});
