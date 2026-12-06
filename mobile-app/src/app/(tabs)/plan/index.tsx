import { useQuery } from "@tanstack/react-query";
import { useRouter } from "expo-router";
import { Pressable, ScrollView, StyleSheet, View } from "react-native";
import { Screen } from "../../../components/Glass";
import { AppText as Text } from "../../../components/Typography";
import {
  Card,
  Icon,
  Notice,
  PrimaryButton,
  SecondaryButton,
  TextButton,
} from "../../../components/ui";
import { usePlanner } from "../../../features/planner/PlannerContext";
import { OWNER, useCatalog } from "../../../features/planner/queries";
import { placeLabel } from "../../../features/planner/viewModel";
import { listOutings } from "../../../services/localStore";
import { newRequestId } from "../../../services/outingApi";
import { formatSourceDate } from "../../../../shared/sourceDates";
import { mToFt } from "../../../services/units";
import { colors, space, type } from "../../../theme/tokens";

export default function PlanHome() {
  const router = useRouter();
  const { state, dispatch } = usePlanner();
  const { catalog, placesById, serviceIssue, refetch, isRefetching } =
    useCatalog();
  const saved = useQuery({ queryKey: ["saved", OWNER], queryFn: listOutings });
  const recent = saved.data?.find((r) => r.snapshot);
  const origin = state.originId ? placesById.get(state.originId) : undefined;
  const destination = state.destinationId
    ? placesById.get(state.destinationId)
    : undefined;
  const missing = !origin
    ? "Choose a starting point to begin."
    : !destination
      ? "Choose a destination to continue."
      : state.originId === state.destinationId
        ? "Choose a destination different from your starting point."
        : null;
  const estimate = state.timePreference;
  const restSummary = estimate
    ? `About ${estimate.minutes} min · ${state.limitFt} ft`
    : `${state.limitFt} ft between planned rests`;
  return (
    <Screen mood="sage">
      <ScrollView contentContainerStyle={styles.content}>
        <View style={styles.intro}>
          <View style={styles.introRow}>
            <Text accessibilityRole="header" style={styles.heading}>
              A walk with room to pause.
            </Text>
            <Icon name="leaf-outline" size={27} color={colors.accent} />
          </View>
          <Text style={styles.support}>
            Plan your way there, one comfortable stretch at a time.
          </Text>
          <Text style={styles.area}>Stanford campus · mapped places</Text>
        </View>
        <View style={{ gap: space.sm }}>
          <Field
            label="Starting point"
            value={origin ? placeLabel(origin) : "Choose a place"}
            icon="location-outline"
            onPress={() => router.push("/plan/start")}
          />
          <Field
            label="Destination"
            value={
              destination
                ? (state.destinationVia?.name ?? placeLabel(destination))
                : "Choose where to go"
            }
            icon="flag-outline"
            onPress={() => router.push("/plan/destination")}
          />
          <Field
            label="Rest preferences"
            value={restSummary}
            detail={`${state.requireBackrest ? "Backrests required" : "Any mapped bench"}${state.allowPicnicTables ? " · Picnic tables included" : ""}${estimate ? ` · Assumed ${estimate.feetPerMinute} ft/min` : ""}`}
            icon="options-outline"
            onPress={() => router.push("/plan/preferences")}
          />
        </View>
        <Text style={styles.support}>
          {state.limitFt === 300 && !estimate
            ? "Starting preference: 300 ft. Change it to suit your plans."
            : "Your rest preference guides the route comparison."}{" "}
          This is not a measurement of your ability.
        </Text>
        {missing ? (
          <Text accessibilityLiveRegion="polite" style={styles.support}>
            {missing}
          </Text>
        ) : null}
        <PrimaryButton
          label="Find a route"
          icon="footsteps-outline"
          disabled={!!missing}
          hint={missing ?? undefined}
          onPress={() => {
            dispatch({ type: "submit", requestId: newRequestId() });
            router.push("/plan/compare");
          }}
        />
        {serviceIssue ? (
          <Notice
            action={
              <SecondaryButton
                label={isRefetching ? "Retrying…" : "Retry connection"}
                disabled={isRefetching}
                onPress={() => refetch()}
              />
            }
          >
            {serviceIssue}{" "}
            {catalog
              ? `Showing places downloaded ${formatSourceDate(catalog.fetchedAt.slice(0, 10))}.`
              : "Downloaded places remain available."}{" "}
            New routes need a connection.
          </Notice>
        ) : null}
        <View style={styles.help}>
          <TextButton
            label="Try an example"
            icon="play-circle-outline"
            onPress={() => router.push("/plan/help")}
          />
          <TextButton
            label="How it works"
            onPress={() => router.push("/plan/help")}
          />
        </View>
        {recent ? (
          <Card style={{ gap: space.sm }}>
            <Text style={styles.eyebrow}>YOUR RECENT WALK</Text>
            <Text style={styles.recent}>{recent.name}</Text>
            <Text style={styles.support}>
              Review your saved plan or refresh it for another day.
            </Text>
            <PrimaryButton
              label="Plan again"
              icon="refresh"
              onPress={() => {
                const snapshot = recent.snapshot!;
                dispatch({
                  type: "setLimit",
                  ft: Math.round(mToFt(snapshot.prefs.maxStretchM)),
                });
                dispatch({
                  type: "setRequireBackrest",
                  value: snapshot.prefs.requireBackrest,
                });
                dispatch({
                  type: "setAllowPicnicTables",
                  value: snapshot.prefs.allowPicnicTables,
                });
                dispatch({ type: "setOrigin", id: snapshot.originPlaceId });
                dispatch({
                  type: "setDestination",
                  id: snapshot.destinationPlaceId,
                });
                dispatch({ type: "submit", requestId: newRequestId() });
                router.push("/plan/compare");
              }}
            />
            <SecondaryButton
              label="Open saved walk"
              icon="bookmark-outline"
              onPress={() =>
                router.push({
                  pathname: "/saved/[id]",
                  params: { id: recent.id },
                })
              }
            />
          </Card>
        ) : null}
        <Text style={styles.foot}>
          Places © OpenStreetMap contributors. Mapped seating is not checked in
          person.
        </Text>
      </ScrollView>
    </Screen>
  );
}
function Field({
  label,
  value,
  detail,
  icon,
  onPress,
}: {
  label: string;
  value: string;
  detail?: string;
  icon: Parameters<typeof Icon>[0]["name"];
  onPress: () => void;
}) {
  return (
    <Pressable
      accessibilityRole="button"
      accessibilityLabel={`${label}: ${value}${detail ? `. ${detail}` : ""}. Change`}
      onPress={onPress}
      style={({ pressed }) => [
        styles.field,
        pressed && { backgroundColor: colors.accentSoft },
      ]}
    >
      <View style={styles.fieldIcon}>
        <Icon name={icon} size={23} color={colors.accent} />
      </View>
      <View style={{ flex: 1, gap: 3 }}>
        <Text style={styles.label}>{label}</Text>
        <Text style={styles.value}>{value}</Text>
        {detail ? <Text style={styles.support}>{detail}</Text> : null}
      </View>
      <Icon name="chevron-forward" color={colors.accent} />
    </Pressable>
  );
}
const styles = StyleSheet.create({
  content: {
    padding: space.lg,
    gap: space.md,
    maxWidth: 720,
    width: "100%",
    alignSelf: "center",
    paddingBottom: space.xxl,
  },
  intro: { gap: space.sm, paddingVertical: space.sm },
  introRow: { flexDirection: "row", alignItems: "center", gap: space.md },
  heading: { fontSize: type.title, color: colors.text, flex: 1 },
  support: { fontSize: type.support, color: colors.secondary },
  area: { fontSize: type.caption, color: colors.accent, fontWeight: "600" },
  field: {
    flexDirection: "row",
    alignItems: "center",
    gap: space.md,
    padding: space.lg,
    minHeight: 92,
    borderRadius: 20,
    backgroundColor: colors.surface,
    borderWidth: 1,
    borderColor: colors.hairline,
  },
  fieldIcon: {
    width: 42,
    height: 42,
    borderRadius: 14,
    backgroundColor: colors.accentSoft,
    alignItems: "center",
    justifyContent: "center",
  },
  label: { fontSize: type.caption, color: colors.secondary, fontWeight: "600" },
  value: { fontSize: type.body, color: colors.text, fontWeight: "600" },
  help: {
    flexDirection: "row",
    justifyContent: "space-between",
    flexWrap: "wrap",
    gap: space.sm,
  },
  eyebrow: { fontSize: type.caption, color: colors.accent },
  recent: { fontSize: type.cardTitle, color: colors.text },
  foot: { fontSize: type.caption, color: colors.secondary },
});
