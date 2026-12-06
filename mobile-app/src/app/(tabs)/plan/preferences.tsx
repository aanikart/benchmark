import { useState } from "react";
import { useLocalSearchParams, useRouter } from "expo-router";
import { ScrollView, StyleSheet, View } from "react-native";
import { Screen } from "../../../components/Glass";
import {
  AppText as Text,
  AppTextInput as TextInput,
} from "../../../components/Typography";
import {
  Card,
  LimitStepper,
  Notice,
  PageIntro,
  PrimaryButton,
  SecondaryButton,
  TextButton,
  ToggleRow,
} from "../../../components/ui";
import { seatEligibility } from "../../../../shared/eligibility";
import { useCatalog } from "../../../features/planner/queries";
import { prefsOf, usePlanner } from "../../../features/planner/PlannerContext";
import {
  fmtLimit, fmtMph, ftPerMinuteToMph, ILLUSTRATIVE_MPH, mphToFtPerMinute, timeLimitFt,
  LIMIT_MIN_MILES, LIMIT_MAX_MILES,
  LIMIT_MAX_FT,
  LIMIT_MIN_FT,
} from "../../../services/units";
import { colors, space, type } from "../../../theme/tokens";
export default function Preferences() {
  const router = useRouter();
  const { returnTo } = useLocalSearchParams<{ returnTo?: string }>();
  const returnToPlan = () =>
    returnTo === "plan"
      ? router.replace("/plan")
      : router.canGoBack()
        ? router.back()
        : router.replace("/plan");
  const { state, dispatch } = usePlanner();
  const [mode, setMode] = useState<"distance" | "minutes">(
    state.timePreference ? "minutes" : "distance",
  );
  const [ft, setFt] = useState(state.limitFt);
  const [minutes, setMinutes] = useState(
    String(state.timePreference?.minutes ?? 2),
  );
  const originalPace = state.timePreference?.feetPerMinute;
  const initialPace = originalPace === undefined ? String(ILLUSTRATIVE_MPH) : fmtMph(originalPace);
  const [pace, setPace] = useState(initialPace);
  const [back, setBack] = useState(state.requireBackrest);
  const [arms, setArms] = useState(state.requireArmrests);
  const [tables, setTables] = useState(state.allowPicnicTables);
  const [unsure, setUnsure] = useState(false);
  const { catalog } = useCatalog();
  const seatPrefs = { ...prefsOf(state), requireBackrest: back, requireArmrests: arms, allowPicnicTables: tables };
  const matchingSeats = catalog?.places.filter(place => seatEligibility(place, seatPrefs).eligible).length;
  // Reopening a legacy estimate must not round its stored pace if the field was untouched.
  const feetPerMinute = originalPace !== undefined && pace === initialPace ? originalPace : mphToFtPerMinute(Number(pace));
  const unchangedEstimate = state.timePreference && Number(minutes) === state.timePreference.minutes && pace === initialPace;
  const converted = mode === "distance" ? ft : unchangedEstimate ? state.limitFt :
    timeLimitFt(Number(minutes), ftPerMinuteToMph(feetPerMinute));
  const valid = converted !== null && Number.isFinite(converted) && converted >= LIMIT_MIN_FT && converted <= LIMIT_MAX_FT;
  return (
    <Screen mood="sage">
      <ScrollView
        keyboardShouldPersistTaps="handled"
        contentContainerStyle={styles.content}
      >
        <PageIntro
          title="Room to rest"
          note="Choose the longest stretch you would prefer between planned rests."
        />
        <View style={styles.row}>
          <SecondaryButton
            label={mode === "distance" ? "✓ Distance" : "Distance"}
            onPress={() => setMode("distance")}
          />
          <SecondaryButton
            label={mode === "minutes" ? "✓ Minutes" : "Minutes"}
            onPress={() => setMode("minutes")}
          />
        </View>
        <Card style={{ gap: space.md }}>
          {mode === "distance" ? (
            <>
              <LimitStepper
                valueFt={ft}
                onChange={(value) =>
                  setFt(Math.min(LIMIT_MAX_FT, Math.max(LIMIT_MIN_FT, value)))
                }
              />
              <Text style={styles.body}>
                This distance is a planning preference, not a test of your
                ability.
              </Text>
            </>
          ) : (
            <>
              <Text style={styles.label}>Minutes between rests</Text>
              <TextInput
                accessibilityLabel="Minutes between rests"
                keyboardType="decimal-pad"
                value={minutes}
                onChangeText={setMinutes}
                style={styles.input}
              />
              <Text style={styles.label}>Assumed pace (mph)</Text>
              <TextInput
                accessibilityLabel="Assumed pace in miles per hour"
                keyboardType="decimal-pad"
                value={pace}
                onChangeText={setPace}
                style={styles.input}
              />
              <Text style={styles.body}>
                The example pace is {ILLUSTRATIVE_MPH} mph. Adjust it to estimate the distance you want between rests.
              </Text>
              <Text accessibilityLiveRegion="polite" style={styles.result}>
                {valid
                  ? `${minutes} min at ${pace} mph ≈ ${fmtLimit(converted!)}`
                  : `Enter positive minutes and a pace of 0.5–4.6 mph for a distance of ${LIMIT_MIN_MILES}–${LIMIT_MAX_MILES} mi.`}
              </Text>
              <Notice>
                Time is approximate. Your chosen pace sets this distance
                preference. Route timelines illustrate an assumed {ILLUSTRATIVE_MPH} mph.
              </Notice>
            </>
          )}
        </Card>
        <TextButton label="I'm not sure" onPress={() => setUnsure(!unsure)} />
        {unsure ? (
          <Notice>
            You can keep the current distance while exploring routes, or choose
            a short familiar destination. Benchmark has not measured your
            walking capacity. You can change this preference at any time.
          </Notice>
        ) : null}
        <Card style={{ gap: space.md }}>
          <ToggleRow
            label="Require a mapped backrest"
            detail="Unknown backrests won't count"
            value={back}
            onValueChange={setBack}
          />
          <ToggleRow
            label="Require mapped armrests"
            detail="Only seats with documented armrests count toward your rest distance"
            value={arms}
            onValueChange={setArms}
          />
          <ToggleRow
            label="Include picnic tables"
            detail="Count mapped picnic tables as planned rests"
            value={tables}
            onValueChange={setTables}
          />
          {(back || arms) && matchingSeats !== undefined ? <Text style={styles.body} accessibilityLiveRegion="polite">
            {matchingSeats === 0
              ? "No seats in the current campus map document all your requirements. We can still check whether a direct walk fits your rest distance."
              : `${matchingSeats} campus ${matchingSeats === 1 ? "seat has" : "seats have"} the features you require. A route can count one when its path reaches it.`}
          </Text> : null}
        </Card>
        <PrimaryButton
          label="Save preferences"
          disabled={!valid}
          onPress={() => {
            if (!valid || converted === null) return;
            dispatch({
              type: "applyPreferences",
              ft: converted,
              requireBackrest: back,
              requireArmrests: arms,
              allowPicnicTables: tables,
              timePreference:
                mode === "minutes"
                  ? { minutes: Number(minutes), feetPerMinute }
                  : undefined,
            });
            returnToPlan();
          }}
        />
        <TextButton label="Cancel changes" onPress={() => returnToPlan()} />
      </ScrollView>
    </Screen>
  );
}
const styles = StyleSheet.create({
  content: {
    padding: space.lg,
    gap: space.md,
    maxWidth: 720,
    width: "100%",
    alignSelf: "center",
  },
  row: { flexDirection: "row", flexWrap: "wrap", gap: space.md },
  body: { fontSize: type.support, color: colors.secondary },
  label: { fontSize: type.body, color: colors.text, fontWeight: "600" },
  input: {
    backgroundColor: colors.surfaceTint,
    color: colors.text,
    padding: space.md,
    minHeight: 52,
    fontSize: type.body,
    borderRadius: 12,
  },
  result: { fontSize: type.body, color: colors.accent, fontWeight: "600" },
});
