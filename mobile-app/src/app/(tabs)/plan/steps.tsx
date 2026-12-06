import { Screen } from "../../../components/Glass";
import { Stack, useFocusEffect, useRouter } from "expo-router";
import * as Speech from "expo-speech";
import { useCallback, useEffect, useMemo, useRef, useState } from "react";
import type { ScrollViewInstance } from "react-native";
import { Modal, Pressable, ScrollView, StyleSheet, View } from "react-native";
import { SafeAreaView } from "react-native-safe-area-context";
import { AppText as Text } from "../../../components/Typography";
import { RouteMap } from "../../../components/RouteMap";
import { RouteTimeline } from "../../../components/RouteTimeline";
import { GuideProgress, useReducedMotion } from "../../../components/GuideProgress";
import { distanceToWaypoint } from "../../../features/planner/guideDistance";
import { seatEligibility } from "../../../../shared/eligibility";
import { Attribution, Card, IconTile, Notice, PrimaryButton, SecondaryButton, StatTile, StatusBadge, TextButton } from "../../../components/ui";
import { prefsOf, usePlanner } from "../../../features/planner/PlannerContext";
import { useCatalog, useComparison } from "../../../features/planner/queries";
import { contextualPlaceLabel, destinationLabel, placeLabel, routeCardModel } from "../../../features/planner/viewModel";
import { fmtLimit, fmtMiles, speakableDistances, spokenMiles } from "../../../services/units";
import { colors, fonts, space, type } from "../../../theme/tokens";

// Session-only progress; keyed by exact search and route, never interpreted as location.
const guideProgress = new Map<string, number>();

export default function RouteSteps() {
  const router = useRouter();
  const scrollRef = useRef<ScrollViewInstance>(null);
  const { state } = usePlanner();
  const reduced = useReducedMotion();
  const { placesById, placeContext } = useCatalog();
  const cmp = useComparison(state.submitted);
  const progressKey = `${state.submitted?.requestId}:${state.selectedRouteId}`;
  const [stepIndex, setStepIndex] = useState(() => guideProgress.get(progressKey) ?? 0);
  const [speaking, setSpeaking] = useState(false);
  const [speechError, setSpeechError] = useState(false);
  const [showAll, setShowAll] = useState(false);
  const [showMap, setShowMap] = useState(false);
  const [mapRevision, setMapRevision] = useState(0);
  const candidate = cmp.data && state.selectedRouteId
    ? [cmp.data.direct, cmp.data.alternative].find((c) => c?.id === state.selectedRouteId) ?? null : null;
  const preview = useMemo(() => new Set(state.previewWithout), [state.previewWithout]);
  const prefs = prefsOf(state);
  const model = useMemo(() => candidate && cmp.data
    ? routeCardModel(candidate, cmp.data.direct, placesById, prefs, preview) : null,
    [candidate, cmp.data, placesById, state.limitFt, state.requireBackrest, state.requireArmrests, state.allowPicnicTables, state.excludedPlaceIds, preview]);

  useEffect(() => { setStepIndex(guideProgress.get(progressKey) ?? 0); }, [progressKey]);
  useFocusEffect(useCallback(() => () => { void Speech.stop(); setSpeaking(false); }, []));
  useEffect(() => { void Speech.stop(); setSpeaking(false); setSpeechError(false); }, [stepIndex]);

  if (!candidate || !model || !state.submitted) return (
    <Screen><View style={styles.center}>
      <Text style={styles.body}>This route is no longer available.</Text>
      <SecondaryButton label="Plan this walk again" onPress={() => router.replace("/plan")} />
    </View></Screen>
  );

  const { analysis, stops } = model.evaluation;
  const instructions = candidate.route.steps;
  const current = instructions[stepIndex];
  const finished = instructions.length > 0 && stepIndex >= instructions.length;
  const nextRest = current ? stops.find((s) => s.counted && s.waypointIndex - 1 >= current.legIndex) : undefined;
  const countedByPlace = new Map(stops.map((s) => [s.placeId, s.counted]));
  const previewing = stops.some((s) => s.exclusionReasons.includes("PREVIEW_WITHOUT_STOP"));
  const origin = placesById.get(state.submitted.originId);
  const destination = placesById.get(state.submitted.destinationId);
  const destinationSeat = destination && seatEligibility(destination, prefs).eligible ? destination : undefined;
  const restPlace = nextRest ? placesById.get(nextRest.placeId) : destinationSeat;
  const restLabel = contextualPlaceLabel(restPlace, restPlace ? placeContext.get(restPlace.id) : undefined);
  const destinationName = destinationLabel(destination, state.destinationVia, destination ? placeContext.get(destination.id) : undefined);
  const restDistance = restPlace ? distanceToWaypoint(candidate.route, stepIndex, nextRest?.waypointIndex ?? candidate.route.legMetres.length) : null;
  const restHeading = nextRest ? "Next planned rest" : destinationSeat ? "Seat at destination" : "Next planned rest";
  const approach = restPlace && !nextRest ? candidate.route.snapOffsetsM.at(-1) ?? 0 : 0;
  const restDetails = restPlace ? [
    restDistance === null ? "" : `About ${fmtMiles(restDistance)} along the path from the start of this step.`,
    approach > 1 ? `The mapped seat is ${fmtMiles(approach)} from the path endpoint.` : "",
    "Seat and approach unconfirmed.",
  ].filter(Boolean).join(" ") : "";
  const moveTo = (index: number) => {
    const next = Math.max(0, Math.min(instructions.length, index));
    setStepIndex(next);
    scrollRef.current?.scrollTo({ y: 0, animated: !reduced });
    guideProgress.set(progressKey, next);
    if (guideProgress.size > 32) guideProgress.delete(guideProgress.keys().next().value!);
  };
  const openStop = (id: string) => { setShowMap(false); router.push({ pathname: "/places/[id]", params: { id } }); };
  const toggleSpeech = async () => {
    if (speaking) { await Speech.stop(); setSpeaking(false); return; }
    if (!current) return;
    setSpeechError(false); setSpeaking(true);
    const words = `${current.instruction}. This instruction covers ${spokenMiles(current.distanceM)}. ${restPlace ? `${restHeading}: ${restLabel}. ${restDetails}` : "No further rest stop planned."} This guide advances manually.`;
    try {
      Speech.speak(speakableDistances(words), { onDone: () => setSpeaking(false), onStopped: () => setSpeaking(false), onError: () => { setSpeaking(false); setSpeechError(true); } });
    } catch { setSpeaking(false); setSpeechError(true); }
  };

  return (
    <Screen mood="fern">
      <Stack.Screen options={{ title: "Walk guide" }} />
      <ScrollView ref={scrollRef} contentContainerStyle={styles.content}>
        <View style={{ gap: space.xs }}>
          <Text accessibilityRole="header" style={styles.routeTitle}>{model.title}</Text>
          <Text style={styles.support}>To {destinationName}</Text>
        </View>
        <Text style={styles.caption}>Manual guide · Location not tracked. Advance with Next step.</Text>
        {!analysis.withinMappedPreference ? <Pressable accessibilityRole="button" accessibilityLabel={`This route exceeds your ${speakableDistances(fmtLimit(state.limitFt))} rest preference. Choose another route`} onPress={() => router.back()} style={styles.compactNotice}><Text style={styles.support}>A stretch exceeds your {fmtLimit(state.limitFt)} preference. <Text style={{ fontFamily: fonts.strong, color: colors.accentDark }}>Change route →</Text></Text></Pressable> : null}
        {cmp.data && !cmp.data.searchComplete ? <Notice>The route search was incomplete. Other options may be missing.</Notice> : null}
        {previewing ? <Notice>Preview only: a planned rest is being skipped. Open its details to restore it before saving.</Notice> : null}
        {instructions.length > 0 ? <GuideProgress completed={Math.min(stepIndex, instructions.length)} total={instructions.length} reduced={reduced} /> : null}
        {current ? (
          <Card style={{ gap: space.md }}>
            <Text style={styles.eyebrow}>STEP {stepIndex + 1} OF {instructions.length}</Text>
            <Text accessibilityRole="header" accessibilityLiveRegion="polite" style={styles.instruction}>{current.instruction}</Text>
            <Text style={styles.body}>This instruction: <Text style={{ fontFamily: fonts.strong }}>{fmtMiles(current.distanceM)}</Text></Text>
            <PrimaryButton label={stepIndex === instructions.length - 1 ? "Finish guide" : "Next step"} onPress={() => moveTo(stepIndex + 1)} />
            <View style={styles.controls}>
              <SecondaryButton label="Previous" disabled={stepIndex === 0} onPress={() => moveTo(stepIndex - 1)} />
              <SecondaryButton label={speaking ? "Stop reading" : "Read this step"} onPress={toggleSpeech} />
            </View>
            {speechError ? <Text style={styles.support}>Read-aloud is unavailable. The full instruction is shown above.</Text> : null}
            <View style={styles.rest}>
              <IconTile name="bench" palette="seat" size={40} />
              <View style={{ flex: 1 }}>
                <Text style={styles.eyebrow}>{restHeading}</Text>
                {restPlace ? <>
                  <Pressable accessibilityRole="button" accessibilityLabel={`View seat details for ${restLabel}`}
                    onPress={() => openStop(restPlace.id)} style={styles.restLink}>
                    <Text style={styles.restName}>{restLabel}</Text>
                  </Pressable>
                  <Text style={styles.caption}>{restDetails}</Text>
                </> : <Text style={styles.support}>No further rest stop planned.</Text>}
              </View>
            </View>
          </Card>
        ) : finished ? (
          <Card style={{ gap: space.md }}>
            <Text accessibilityRole="header" style={styles.title}>End of the guide</Text>
            <Text style={styles.body}>You have reached the final instruction in the plan. This does not confirm your physical location.</Text>
            <SecondaryButton label="Previous step" onPress={() => moveTo(stepIndex - 1)} />
            <SecondaryButton label="Add a walk entry" onPress={() => router.push({ pathname: "/walks/new", params: { title: `Walk to ${destinationName}` } })} />
            <TextButton label="Start guide again" onPress={() => moveTo(0)} />
          </Card>
        ) : <Notice>Turn instructions are not available for this route. Use the map and planned stops below; no directions have been invented.</Notice>}
        <View style={styles.controls}>
          <SecondaryButton label="Open full map" icon="map-outline" onPress={() => setShowMap(true)} />
          <SecondaryButton label={showAll ? "Hide all steps" : "All steps & stops"} onPress={() => setShowAll((v) => !v)} />
        </View>
        {showAll || !instructions.length ? (
          <View style={{ gap: space.md }}>
            <Card style={{ gap: space.md }}>
              <View style={styles.controls}>
                <StatTile label="Longest stretch" value={fmtMiles(analysis.longestMappedStretchMetres)} tone={analysis.withinMappedPreference ? "accent" : "caution"} />
                <StatTile label="Way there" value={fmtMiles(analysis.totalMetres)} />
              </View>
              <StatusBadge fits={analysis.withinMappedPreference} />
            </Card>
            {instructions.map((s, i) => <SecondaryButton key={i} label={`${i + 1}. ${s.instruction} · ${fmtMiles(s.distanceM)}`} onPress={() => { moveTo(i); setShowAll(false); }} />)}
            <RouteTimeline candidate={candidate} evaluation={model.evaluation} placesById={placesById} startLabel={placeLabel(origin)} endLabel={destinationName} onStopPress={openStop} />
          </View>
        ) : null}
        <SecondaryButton label="Save plan" icon="bookmark-outline" disabled={previewing} onPress={() => router.push("/modals/save")} />
        <Attribution lines={[candidate.route.attribution]} />
      </ScrollView>
      <Modal visible={showMap} animationType={reduced ? "none" : "slide"} onRequestClose={() => setShowMap(false)}>
        <SafeAreaView style={styles.modal}>
          <View style={styles.mapHeader}>
            <Text accessibilityRole="header" style={styles.title}>Your route map</Text>
            <TextButton label="Close map" onPress={() => setShowMap(false)} />
          </View>
          <Text style={styles.support}>Start → numbered stops → destination. Seats are mapped, not confirmed available.</Text>
          <View style={{ flex: 1, minHeight: 220 }}>
            <RouteMap key={mapRevision} expanded candidate={candidate} placesById={placesById} countedByPlace={countedByPlace} onStopPress={openStop} />
          </View>
          <SecondaryButton label="Fit entire route" onPress={() => setMapRevision((v) => v + 1)} />
          <Text style={styles.caption}>The route line is the selected plan. This map does not track your location.</Text>
        </SafeAreaView>
      </Modal>
    </Screen>
  );
}

const styles = StyleSheet.create({
  content: { padding: space.lg, paddingBottom: space.xxl, gap: space.lg, width: "100%", maxWidth: 760, alignSelf: "center" },
  center: { flex: 1, padding: space.xl, gap: space.lg, justifyContent: "center" },
  routeTitle: { fontSize: type.cardTitle, color: colors.text },
  compactNotice: { backgroundColor: colors.cautionBg, padding: space.sm, minHeight: 48, justifyContent: "center", borderRadius: 12 },
  title: { fontSize: type.title, color: colors.text },
  instruction: { fontSize: 28, color: colors.text },
  eyebrow: { fontSize: type.caption, fontFamily: fonts.strong, color: colors.accentDark },
  body: { fontSize: type.body, color: colors.text },
  support: { fontSize: type.support, color: colors.secondary },
  caption: { fontSize: type.caption, color: colors.secondary },
  controls: { flexDirection: "row", flexWrap: "wrap", gap: space.sm },
  rest: { flexDirection: "row", alignItems: "flex-start", backgroundColor: colors.accentSoft, padding: space.md, borderRadius: 16, gap: space.sm },
  restLink: { minHeight: 48, justifyContent: "center" },
  restName: { fontFamily: fonts.strong, fontSize: type.body, color: colors.accentDark, textDecorationLine: "underline" },
  modal: { flex: 1, backgroundColor: colors.canvas, padding: space.lg, gap: space.md },
  mapHeader: { flexDirection: "row", flexWrap: "wrap", alignItems: "center", justifyContent: "space-between", gap: space.sm },
});
