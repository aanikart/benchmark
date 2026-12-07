import { Screen } from "../../../components/Glass";
import { useQueryClient } from "@tanstack/react-query";
import { Stack, useFocusEffect, useRouter } from "expo-router";
import { useCallback, useEffect, useMemo, useRef, useState } from "react";
import {
  AccessibilityInfo,
  ActivityIndicator,
  Pressable,
  ScrollView,
  StyleSheet,
  View,
} from "react-native";
import { AppText as Text } from "../../../components/Typography";
import type { Place } from "../../../../shared/contracts";
import { distanceM } from "../../../../shared/geo";
import { RouteChoiceMap } from "../../../components/RouteChoiceMap";
import { WalkGuide } from "../../../components/WalkGuide";
import { Ribbon } from "../../../components/Ribbon";
import {
  Attribution,
  Box,
  Card,
  Chip,
  Icon,
  LimitStepper,
  Notice,
  PageIntro,
  PrimaryButton,
  SecondaryButton,
  StatTile,
  StatusBadge,
  TextButton,
} from "../../../components/ui";
import { TaskSheet } from "../../../components/TaskSheet";
import { ReadAloudButton } from "../../../components/ReadAloudButton";
import { routeExplanation } from "../../../features/planner/routeExplanation";
import {
  prefsOf,
  requirementsChanged,
  usePlanner,
} from "../../../features/planner/PlannerContext";
import { useCatalog, useComparison } from "../../../features/planner/queries";
import {
  destinationLabel,
  placeLabel,
  reasonText,
  routeCardModel,
  recommendRoute,
} from "../../../features/planner/viewModel";
import type { RouteCardModel } from "../../../features/planner/viewModel";
import { ApiError, newRequestId } from "../../../services/outingApi";
import { fmtLimit, fmtMiles, fmtMph } from "../../../services/units";
import { colors, fonts, space, type } from "../../../theme/tokens";

const NO_ALT_TEXT: Record<string, string> = {
  NO_ELIGIBLE_SEATS:
    "We didn't find a bench near this route that fits your settings.",
  NONE_USEFUL:
    "The benches near this route wouldn't shorten your longest stretch.",
  ALL_REJECTED:
    "None of the tested bench detours could be included.",
  SEARCH_INCOMPLETE: "We ran out of time looking for a bench route.",
};

export default function CompareRoutes() {
  const router = useRouter();
  const queryClient = useQueryClient();
  const { state, dispatch } = usePlanner();
  const { placesById, placeContext, catalog } = useCatalog();
  const { submitted } = state;
  const cmp = useComparison(submitted);
  const [editing, setEditing] = useState(false);
  const [showAlternatives, setShowAlternatives] = useState(false);
  const [mapId, setMapId] = useState<string | null>(null);
  const [aboutId, setAboutId] = useState<string | null>(null);
  useEffect(() => {
    setAboutId(null);
    setShowAlternatives(false);
    setMapId(null);
  }, [submitted?.requestId]);
  useFocusEffect(useCallback(() => () => { setAboutId(null); setMapId(null); }, []));

  const prefs = prefsOf(state);
  const preview = useMemo(
    () => new Set(state.previewWithout),
    [state.previewWithout],
  );
  const destination = submitted
    ? placesById.get(submitted.destinationId)
    : undefined;

  // Preference changes re-derive these locally; no network call.
  const cards = useMemo(() => {
    if (!cmp.data) return [];
    const list = [
      cmp.data.direct,
      ...(cmp.data.alternative ? [cmp.data.alternative] : []),
    ];
    return list.map((c) => ({
      candidate: c,
      model: routeCardModel(c, cmp.data!.direct, placesById, prefs, preview),
    }));
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [
    cmp.data,
    placesById,
    state.limitFt,
    state.requireBackrest,
    state.requireArmrests,
    state.excludedPlaceIds,
    state.allowPicnicTables,
    preview,
  ]);

  // One concise announcement after a new result settles.
  const announced = useRef<string | null>(null);
  useEffect(() => {
    if (cmp.data && announced.current !== cmp.data.requestId && cards.length) {
      announced.current = cmp.data.requestId;
      AccessibilityInfo.announceForAccessibility(
        `${cards.length} route${cards.length === 1 ? "" : "s"} found. ${cards.map((c) => c.model.a11ySummary).join(" ")}`,
      );
    }
  }, [cmp.data, cards]);

  if (!submitted) {
    return (
      <Screen mood="fern">
        <View style={styles.center}>
          <Text style={styles.body}>
            This comparison is no longer available.
          </Text>
          <SecondaryButton
            label="Build this plan again"
            onPress={() => router.replace("/plan")}
          />
        </View>
      </Screen>
    );
  }

  const resubmit = () =>
    dispatch({ type: "submit", requestId: newRequestId() });
  const recommended = recommendRoute(cards.map((c) => c.model));
  const rankedCards = recommended
    ? [...cards].sort(
        (a, b) =>
          Number(b.model.id === recommended.id) -
          Number(a.model.id === recommended.id),
      )
    : cards;
  const displayedCards =
    recommended && !showAlternatives ? rankedCards.slice(0, 1) : rankedCards;
  const aboutModel = cards.find((c) => c.model.id === aboutId)?.model;
  const explanation =
    aboutModel && cmp.data
      ? routeExplanation(
          aboutModel,
          cards.map((c) => c.model),
          {
            preferenceMetres: prefs.maxStretchM,
            searchComplete: cmp.data.searchComplete,
            requirementsChanged: requirementsChanged(state),
            preview: preview.size > 0,
          },
        )
      : null;

  return (
    <Screen mood="fern">
      <ScrollView style={styles.screen} contentContainerStyle={styles.content}>
        <Stack.Screen options={{ title: "Choose a route" }} />
        <PageIntro
          title="Your way there"
          note={`To ${destinationLabel(destination, state.destinationVia, destination && placeContext.get(destination.id))}`}
        />

        <Card style={{ gap: space.md }}>
          <View style={styles.limitRow}>
            <View style={{ flex: 1 }}>
              <Text style={styles.limitLabel}>Your pause distance</Text>
              <Text style={styles.limitValue}>{fmtLimit(state.limitFt)}</Text>
              {state.timePreference ? (
                <Text style={styles.support}>
                  About {state.timePreference.minutes} min at your assumed{" "}
                  {fmtMph(state.timePreference.feetPerMinute)} mph. This is an
                  estimate, not a measured pace.
                </Text>
              ) : null}
            </View>
            <TextButton
              label={editing ? "Done" : "Edit"}
              icon={editing ? "checkmark-circle" : "create-outline"}
              accessibilityLabel={
                editing
                  ? "Done changing your pause distance"
                  : "Change your pause distance"
              }
              onPress={() => setEditing((v) => !v)}
            />
          </View>
          {editing ? (
            <LimitStepper
              valueFt={state.limitFt}
              onChange={(ft) => dispatch({ type: "setLimit", ft })}
            />
          ) : null}
        </Card>

        {cmp.isPending ? (
          <View
            style={styles.loading}
            accessibilityRole="progressbar"
            accessibilityLabel="Finding routes"
          >
            <ActivityIndicator color={colors.accent} size="large" />
            <Text style={styles.body}>
              Tracing paths and looking for benches…
            </Text>
          </View>
        ) : null}

        {cmp.isError ? (
          <ErrorState
            error={cmp.error}
            origin={placesById.get(submitted.originId)}
            destination={destination}
            places={catalog?.places ?? []}
            onRetry={() => cmp.refetch()}
            onPick={(which, id) => {
              dispatch({
                type: which === "origin" ? "setOrigin" : "setDestination",
                id,
              });
              dispatch({ type: "submit", requestId: newRequestId() });
            }}
          />
        ) : null}

        {cmp.data ? (
          <>
            {cmp.data.direct.route.source === "campus_paths" ? (
              <Notice>Using downloaded campus paths. Live directions need sign-in and may be unavailable while offline or rate-limited. Closures and current conditions may differ.</Notice>
            ) : null}
            {requirementsChanged(state) ? (
              <Notice
                action={
                  <SecondaryButton
                    label="Look again"
                    icon="refresh"
                    onPress={resubmit}
                  />
                }
              >
                You changed your bench settings. The routes below are
                re-evaluated with your current preferences. Search again to look
                for other options.
              </Notice>
            ) : null}
            {!cmp.data.searchComplete ? (
              <Notice
                action={
                  <SecondaryButton
                    label="Retry search"
                    onPress={() => {
                      queryClient.removeQueries({ queryKey: ["comparison"] });
                      resubmit();
                    }}
                  />
                }
              >
                We ran out of time looking for bench routes. These are the ones
                we finished.
              </Notice>
            ) : null}
            {catalog &&
            Date.now() - Date.parse(cmp.data.catalogFetchedAt) >
              24 * 3600 * 1000 ? (
              <Notice>
                Place data was downloaded more than a day ago. Seats and access
                have not been checked in person.
              </Notice>
            ) : null}

            {recommended ? (
              <View style={{ gap: space.sm }}>
                <Text accessibilityRole="header" style={styles.cardTitle}>
                  Recommended among routes found
                </Text>
                <Text style={styles.support}>
                  The shortest returned route within your rest preference.
                  Mapped seats are not confirmed available.
                </Text>
              </View>
            ) : (
              <Notice
                action={
                  <SecondaryButton
                    label="Change destination or preferences"
                    onPress={() => router.navigate("/plan")}
                  />
                }
              >
                No route found within your rest preference. The options below
                have longer stretches; your settings have not changed.
              </Notice>
            )}
            <SecondaryButton label={cards.length > 1 ? "Compare routes on the map" : "View route on the map"} icon="map-outline"
              onPress={() => setMapId(recommended?.id ?? cards[0].model.id)} />
            {displayedCards.map(({ candidate, model }) => (
              <RouteCard
                key={model.id}
                model={model}
                placesById={placesById}
                counted={model.evaluation.stops.map((s) => s.counted)}
                offsets={candidate.route.snapOffsetsM}
                directTotal={cmp.data!.direct.route.totalMetres}
                preferenceM={prefs.maxStretchM}
                onAbout={() => setAboutId(model.id)}
                onView={() => {
                  dispatch({ type: "selectRoute", id: candidate.id });
                  router.push("/plan/steps");
                }}
              />
            ))}

            <WalkGuide />
            {recommended && cards.length > 1 ? (
              <SecondaryButton
                label={
                  showAlternatives
                    ? "Show recommendation only"
                    : "Compare alternatives"
                }
                onPress={() => setShowAlternatives((v) => !v)}
              />
            ) : null}
            {!cmp.data.alternative ? (
              <Box>
                <Text style={styles.body}>
                  {NO_ALT_TEXT[cmp.data.alternativeReason ?? "NONE_USEFUL"]}
                </Text>
                <Text style={styles.support}>
                  This search checks a limited set of nearby mapped seats. You
                  can choose a different destination or review your preferences.
                </Text>
              </Box>
            ) : null}

            <Text style={styles.footnote}>
              Distances follow mapped paths. Benches come from map data, so we
              can't promise one is there and free today.
            </Text>
            <Attribution lines={[cmp.data.direct.route.attribution]} />
          </>
        ) : null}
      </ScrollView>
      {mapId && cards.length > 0 && <RouteChoiceMap choices={cards} initialId={mapId} placesById={placesById}
        onClose={() => setMapId(null)}
        onUse={(id) => { setMapId(null); dispatch({ type: "selectRoute", id }); router.push("/plan/steps"); }}
        onStop={(id) => { setMapId(null); router.push({ pathname: "/places/[id]", params: { id } }); }} />}
      {aboutModel && explanation ? (
        <TaskSheet title="About this route" onClose={() => setAboutId(null)}>
          <Text accessibilityRole="header" style={styles.cardTitle}>
            {aboutModel.title}
          </Text>
          <Text style={styles.body}>{explanation.reason}</Text>
          <Text style={styles.support}>{explanation.facts}</Text>
          <Text style={styles.support}>{explanation.stops}</Text>
          {explanation.limits.map((line) => (
            <Text key={line} style={styles.support}>
              {line}
            </Text>
          ))}
          <ReadAloudButton text={explanation.spoken} />
          <SecondaryButton
            label="Review rest preferences"
            icon="options-outline"
            onPress={() => {
              setAboutId(null);
              router.push("/plan/preferences");
            }}
          />
          {cards.length > 1 ? (
            <SecondaryButton
              label="Compare all returned routes"
              onPress={() => {
                setShowAlternatives(true);
                setAboutId(null);
              }}
            />
          ) : null}
          <Text style={styles.footnote}>
            Audio follows this explanation. Device volume and silent mode can
            affect playback.
          </Text>
        </TaskSheet>
      ) : null}
    </Screen>
  );
}

function ErrorState({
  error,
  origin,
  destination,
  places,
  onRetry,
  onPick,
}: {
  error: unknown;
  origin: Place | undefined;
  destination: Place | undefined;
  places: readonly Place[];
  onRetry: () => void;
  onPick: (which: "origin" | "destination", id: string) => void;
}) {
  const e =
    error instanceof ApiError
      ? error
      : new ApiError("SOURCE_UNAVAILABLE", "Something went wrong.");
  if (e.code === "NO_ROUTABLE_POINT" && e.failedEndpoints.length > 0) {
    return (
      <View style={{ gap: space.md }}>
        {e.failedEndpoints.map((which) => {
          const failed = which === "origin" ? origin : destination;
          const other = which === "origin" ? destination : origin;
          if (!failed) return null;
          // Unverified nearby point choices; nothing is routed until the person picks one.
          const nearby = places
            .filter(
              (p) =>
                p.role === "landmark" &&
                p.routingPoint &&
                p.id !== failed.id &&
                p.id !== other?.id,
            )
            .map((p) => ({
              p,
              d: distanceM(failed.displayCoordinate, p.displayCoordinate),
            }))
            .sort((a, b) => a.d - b.d || a.p.id.localeCompare(b.p.id))
            .slice(0, 3);
          return (
            <Notice
              key={which}
              action={
                <View style={{ gap: space.sm }}>
                  {nearby.map(({ p, d }) => (
                    <SecondaryButton
                      key={p.id}
                      label={`${placeLabel(p)} · ~${fmtMiles(d)} away`}
                      onPress={() => onPick(which, p.id)}
                    />
                  ))}
                </View>
              }
            >
              {`${placeLabel(failed)} has no mapped walking path within the approach limit (about 0.04 mi), so a route can't ${which === "origin" ? "start" : "end"} there. ` +
                "Choose a nearby point instead (not yet checked):"}
            </Notice>
          );
        })}
      </View>
    );
  }
  const wait =
    e.code === "RATE_LIMITED" && e.retryAfterSeconds
      ? ` Try again in about ${e.retryAfterSeconds} seconds.`
      : "";
  return (
    <Notice action={<SecondaryButton label="Retry" onPress={onRetry} />}>
      {e.message + wait} Your plan is still here.
    </Notice>
  );
}

function RouteCard({
  model,
  placesById,
  counted,
  offsets,
  directTotal,
  preferenceM,
  onView,
  onAbout,
}: {
  model: RouteCardModel;
  placesById: ReadonlyMap<string, Place>;
  counted: boolean[];
  offsets: readonly number[];
  directTotal: number;
  preferenceM: number;
  onView: () => void;
  onAbout: () => void;
}) {
  const [showWhy, setShowWhy] = useState(false);
  const { analysis, stops } = model.evaluation;
  const fits = analysis.withinMappedPreference;
  const st = analysis.stretchesMetres;
  const uncounted = stops.filter((s) => !s.counted);
  const extra = analysis.totalMetres - directTotal;
  const isDirect = stops.length === 0;
  const access = [
    offsets[0] > 10 ? `begins about ${fmtMiles(offsets[0])} from your starting place` : "",
    offsets[offsets.length - 1] > 10 ? `ends about ${fmtMiles(offsets[offsets.length - 1])} from your destination` : "",
  ].filter(Boolean).join(" and ");

  return (
    <Card style={styles.card}>
      <View style={styles.cardHead}>
        <View style={{ flex: 1 }}>
          <Text style={styles.cardKicker}>
            {isDirect ? "Fewer footsteps" : "A moment to pause"}
          </Text>
          <Text accessibilityRole="header" style={styles.cardTitle}>
            {model.title}
          </Text>
        </View>
        <StatusBadge fits={fits} size="lg" />
      </View>

      <View style={styles.stats}>
        <StatTile
          label="Longest stretch"
          value={fmtMiles(analysis.longestMappedStretchMetres)}
          tone={fits ? "accent" : "caution"}
          a11y={`Longest stretch without a planned rest about ${fmtMiles(analysis.longestMappedStretchMetres)}, ${fits ? "within" : "over"} your limit`}
        />
        <StatTile
          label="Way there"
          value={fmtMiles(analysis.totalMetres)}
          a11y={`Distance to the destination about ${fmtMiles(analysis.totalMetres)}`}
        />
      </View>

      {access ? <Text style={styles.support}>The mapped path {access}. Route distances cover the path only.</Text> : null}

      <View style={styles.chips}>
        <Chip
          icon={model.countedStops ? "checkmark-circle" : "remove"}
          label={
            model.countedStops
              ? `${model.countedStops} mapped rest${model.countedStops === 1 ? "" : "s"}`
              : "No rest stop planned"
          }
          tone={model.countedStops ? "accent" : "neutral"}
        />
        {!isDirect ? (
          <Chip
            icon="walk"
            label={extra < 1 ? "No detour" : `+${fmtMiles(extra)} detour`}
          />
        ) : null}
        {uncounted.length > 0 ? (
          <Pressable
            accessibilityRole="button"
            accessibilityState={{ expanded: showWhy }}
            accessibilityLabel={`${uncounted.length} stop not counted as a rest. Why?`}
            onPress={() => setShowWhy((v) => !v)}
            hitSlop={10}
          >
            <Chip
              icon="help-circle-outline"
              label={`${uncounted.length} we can't count on`}
              tone="caution"
            />
          </Pressable>
        ) : null}
      </View>
      {showWhy
        ? uncounted.map((s) => (
            <View key={s.occurrenceId} style={styles.whyBox}>
              <Text style={styles.whyText}>
                <Text style={{ fontWeight: "700" }}>
                  {placeLabel(placesById.get(s.placeId))}
                </Text>
                : {s.exclusionReasons.map(reasonText).join("; ")}.
              </Text>
            </View>
          ))
        : null}

      {!isDirect ? (
        <View style={styles.ribbonWrap}>
          <Ribbon
            legMetres={analysis.legMetres}
            counted={counted}
            preferenceM={preferenceM}
          />
          <Text style={styles.ribbonText}>
            {st.length > 1
              ? `Walk ${st.map((m) => fmtMiles(m)).join(", pause, ")}`
              : `One unbroken ${fmtMiles(st[0])}`}
          </Text>
        </View>
      ) : null}

      <View style={styles.tradeoff}>
        <Icon
          name="chatbubble-ellipses-outline"
          size={18}
          color={colors.secondary}
        />
        <Text style={styles.tradeoffText}>{model.tradeoff}</Text>
      </View>

      <PrimaryButton
        label={`Open walk guide`}
        icon="footsteps-outline"
        onPress={onView}
      />
      <TextButton
        label="About this route"
        accessibilityLabel={`About ${model.title}`}
        icon="information-circle-outline"
        onPress={onAbout}
      />
    </Card>
  );
}

const styles = StyleSheet.create({
  screen: { flex: 1, backgroundColor: "transparent" },
  content: {
    padding: space.lg,
    paddingBottom: space.xxl,
    gap: space.lg,
    width: "100%",
    maxWidth: 760,
    alignSelf: "center",
  },
  center: {
    flex: 1,
    padding: space.xl,
    gap: space.lg,
    justifyContent: "center",
    backgroundColor: "transparent",
  },
  loading: { alignItems: "center", gap: space.md, paddingVertical: space.xxl },
  body: { fontSize: type.body, color: colors.text, lineHeight: 24 },
  support: { fontSize: type.support, color: colors.secondary, lineHeight: 21 },
  limitRow: { flexDirection: "row", alignItems: "center", gap: space.md },
  limitLabel: {
    fontSize: type.caption,
    fontWeight: "700",
    letterSpacing: 0.5,
    color: colors.secondary,
  },
  limitValue: {
    fontFamily: fonts.strong,
    fontSize: type.cardTitle + 2,
    fontVariant: ["tabular-nums"],
    color: colors.text,
  },
  card: { gap: space.md },
  cardHead: { flexDirection: "row", alignItems: "flex-start", gap: space.sm },
  cardKicker: {
    fontSize: type.caption,
    fontWeight: "800",
    letterSpacing: 1,
    color: colors.accent,
  },
  cardTitle: {
    fontSize: type.cardTitle,
    fontWeight: "800",
    color: colors.text,
    marginTop: 2,
  },
  stats: { flexDirection: "row", flexWrap: "wrap", gap: space.sm },
  chips: { flexDirection: "row", flexWrap: "wrap", gap: space.sm },
  whyBox: {
    backgroundColor: colors.cautionBg,
    borderRadius: 12,
    padding: space.md,
  },
  whyText: {
    fontSize: type.support,
    color: colors.cautionText,
    lineHeight: 21,
  },
  ribbonWrap: { alignItems: "center", gap: 4, paddingVertical: space.xs },
  ribbonText: {
    fontSize: type.caption + 1,
    color: colors.secondary,
    fontWeight: "600",
  },
  tradeoff: { flexDirection: "row", gap: space.sm, alignItems: "flex-start" },
  tradeoffText: {
    flex: 1,
    fontSize: type.support,
    color: colors.secondary,
    lineHeight: 21,
  },
  footnote: {
    fontSize: type.caption,
    color: colors.secondary,
    textAlign: "center",
    lineHeight: 18,
  },
});
