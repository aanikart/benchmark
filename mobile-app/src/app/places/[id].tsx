import { BenchLocationMap } from "../../components/BenchLocationMap";
import { Screen } from "../../components/Glass";
import { useLocalSearchParams, useRouter } from "expo-router";
import { Linking, ScrollView, StyleSheet, View } from "react-native";
import { AppText as Text } from "../../components/Typography";
import { seatEligibility } from "../../../shared/eligibility";
import { formatSourceDate } from "../../../shared/sourceDates";
import { Box, IconTile, Notice, PrimaryButton, SecondaryButton, SectionLabel } from "../../components/ui";
import { prefsOf, usePlanner } from "../../features/planner/PlannerContext";
import { useCatalog, useComparison } from "../../features/planner/queries";
import { contextualPlaceLabel, kindIcon, kindLine, kindTone, known, placeLabel, reasonText } from "../../features/planner/viewModel";
import { colors, space, type } from "../../theme/tokens";

export default function PlaceDetail() {
  const router = useRouter();
  const { id, pick, anchorId } = useLocalSearchParams<{ id: string; pick?: string; anchorId?: string }>();
  const { state, dispatch } = usePlanner();
  const { catalog, placesById, placeContext } = useCatalog();
  const cmp = useComparison(state.submitted);
  const place = id ? placesById.get(id) : undefined;

  if (!place) {
    return (
      <Screen mood="sage" tabs={false}><View style={styles.center}>
        <Text style={styles.body}>This place isn't in the current download.</Text>
        <SecondaryButton label="Close" onPress={() => router.back()} />
      </View></Screen>
    );
  }

  const isSeat = place.role === "seat";
  const eligibility = seatEligibility(place, prefsOf(state));
  const selected = [cmp.data?.direct, cmp.data?.alternative].find((c) => c?.id === state.selectedRouteId);
  const onSelectedRoute = !!selected?.stopPlaceIds.includes(place.id);
  const previewing = state.previewWithout.includes(place.id);
  const access = place.tags.access;
  const anchor = anchorId ? placesById.get(anchorId) : undefined;
  const walkingStart = anchor?.routingPoint ? anchor : undefined;
  const chooseBench = pick === "bench" && place.kind === "bench" && eligibility.eligible && place.id !== anchor?.id;

  return (
    <Screen mood="sage" tabs={false}><ScrollView style={styles.screen} contentContainerStyle={styles.content}>
      <View style={styles.hero}>
        <IconTile name={kindIcon(place)} palette={kindTone(place)} size={56} tone="solid" />
        <Text accessibilityRole="header" style={styles.title}>{contextualPlaceLabel(place, placeContext.get(place.id))}</Text>
      </View>
      <Text style={styles.support}>
        {[kindLine(place), place.name || !isSeat ? placeContext.get(place.id) : null, place.name ? null : "no name in OpenStreetMap"].filter(Boolean).join(" · ")}
      </Text>

      {chooseBench ? <PrimaryButton
        label={walkingStart ? `Plan a walk from ${placeLabel(walkingStart)}` : "Use bench as destination"}
        icon="footsteps-outline"
        onPress={() => {
          if (walkingStart) dispatch({ type: "setOrigin", id: walkingStart.id });
          dispatch({ type: "setDestination", id: place.id });
          router.dismissTo("/plan");
        }}
      /> : null}

      {chooseBench && anchor && !walkingStart ? <Text style={styles.support}>{placeLabel(anchor)} is mapped as an area. Choose a walking start in the planner.</Text> : null}
      {isSeat && catalog ? <BenchLocationMap place={place} anchor={anchor} areas={catalog.areas} /> : null}

      <SectionLabel>What the map tells us</SectionLabel>
      <Box style={styles.rows}>
        {isSeat ? (
          <>
            <Row label="Seating" value={place.seating === "yes" ? "Yes, according to OpenStreetMap" : known(place.seating)} />
            <Row label="Backrest" value={place.backrest === "unknown" ? "Not mapped" : `${known(place.backrest)}, according to OpenStreetMap`} />
            <Row label="Armrests" value={place.armrest === "unknown" ? "Not mapped" : `${known(place.armrest)}, according to OpenStreetMap`} />
          </>
        ) : (
          <Row label="Seating" value="Not mapped — not counted as a rest" />
        )}
        <Row label="Access restrictions" value={access ? `Mapped as “${access}”` : "Not mapped"} />
        {place.tags.opening_hours ? <Row label="Opening hours" value={place.tags.opening_hours} /> : null}
        <Row label="Location" value={place.coordinateKind === "node" ? "Mapped as a point" : "Approximate (mapped as an area)"} />
        <Row label="Approach from route" value="Unconfirmed" />
        <Row label="Currently usable" value="Unconfirmed" />
      </Box>

      {isSeat && !eligibility.eligible ? (
        <Notice>Not counted as a rest: {eligibility.reasons.map(reasonText).join("; ")}.</Notice>
      ) : null}

      <SectionLabel>How fresh is this?</SectionLabel>
      <Box style={styles.rows}>
        <Row label="OpenStreetMap last edited" value={formatSourceDate(place.sourceEditedAt?.slice(0, 7) ?? null)} />
        <Row label="Mapper's check date" value={formatSourceDate(place.mappedCheckDate)} />
        <Row label="Mapper's survey date" value={formatSourceDate(place.mappedSurveyDate)} />
        <Row label="Downloaded" value={formatSourceDate(place.fetchedAt.slice(0, 10))} />
        {place.alsoMappedAs.length ? <Row label="Also mapped as" value={place.alsoMappedAs.join(", ")} /> : null}
      </Box>
      <Text style={styles.support}>
        These dates come from OpenStreetMap volunteers and our last download. We haven't visited this spot ourselves.
      </Text>

      {onSelectedRoute ? (
        <View style={{ gap: space.sm }}>
          <PrimaryButton
            label={previewing ? "Bring this pause back" : "What if I can't sit here?"}
            onPress={() => {
              dispatch({ type: "togglePreview", placeId: place.id });
              router.back();
            }}
          />
          <Text style={styles.support}>
            {previewing
              ? "Counts this spot as a pause on your walk again."
              : "Shows the same path without pausing here, so you see how long the walk gets. It doesn't find a different route."}
          </Text>
        </View>
      ) : null}

      <SecondaryButton
        label="View OpenStreetMap entry"
        icon="map-outline"
        onPress={() => Linking.openURL(`https://www.openstreetmap.org/${place.id}`)}
      />
      <Text style={styles.attribution}>© OpenStreetMap contributors</Text>
    </ScrollView></Screen>
  );
}

function Row({ label, value }: { label: string; value: string }) {
  return (
    <View style={styles.row} accessible accessibilityLabel={`${label}: ${value}`}>
      <Text style={styles.rowLabel}>{label}</Text>
      <Text style={styles.rowValue}>{value}</Text>
    </View>
  );
}

const styles = StyleSheet.create({
  screen: { flex: 1, backgroundColor: "transparent" },
  content: { maxWidth: 720, width: "100%", alignSelf: "center", padding: space.lg, paddingBottom: space.xxl, gap: space.md },
  hero: { gap: space.md, alignItems: "flex-start" },
  center: { flex: 1, padding: space.xl, gap: space.lg, justifyContent: "center", backgroundColor: "transparent" },
  title: { fontSize: type.title, fontWeight: "800", color: colors.text },
  body: { fontSize: type.body, color: colors.text },
  support: { fontSize: type.support, color: colors.secondary },
  rows: { gap: 0, paddingVertical: space.xs },
  row: { gap: 2, paddingVertical: space.sm, borderBottomWidth: 1, borderBottomColor: colors.hairline },
  rowLabel: { fontSize: type.support, color: colors.secondary },
  rowValue: { fontSize: type.body, color: colors.text, fontWeight: "600" },
  attribution: { fontSize: 12, color: colors.secondary, textAlign: "center" },
});
