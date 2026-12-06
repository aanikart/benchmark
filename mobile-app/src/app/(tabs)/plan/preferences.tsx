import { useState } from "react";
import { useRouter } from "expo-router";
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
import { usePlanner } from "../../../features/planner/PlannerContext";
import {
  ILLUSTRATIVE_PACE_FT_PER_MIN,
  LIMIT_MAX_FT,
  LIMIT_MIN_FT,
} from "../../../services/units";
import { colors, space, type } from "../../../theme/tokens";
export default function Preferences() {
  const router = useRouter();
  const returnToPlan = () =>
    router.canGoBack() ? router.back() : router.replace("/plan");
  const { state, dispatch } = usePlanner();
  const [mode, setMode] = useState<"distance" | "minutes">(
    state.timePreference ? "minutes" : "distance",
  );
  const [ft, setFt] = useState(state.limitFt);
  const [minutes, setMinutes] = useState(
    String(state.timePreference?.minutes ?? 2),
  );
  const [pace, setPace] = useState(
    String(state.timePreference?.feetPerMinute ?? ILLUSTRATIVE_PACE_FT_PER_MIN),
  );
  const [back, setBack] = useState(state.requireBackrest);
  const [tables, setTables] = useState(state.allowPicnicTables);
  const [unsure, setUnsure] = useState(false);
  const converted =
    mode === "distance" ? ft : Math.round(Number(minutes) * Number(pace));
  const valid =
    Number.isFinite(converted) &&
    converted >= LIMIT_MIN_FT &&
    converted <= LIMIT_MAX_FT &&
    (mode === "distance" ||
      (Number(minutes) > 0 && Number(pace) >= 50 && Number(pace) <= 400));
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
              <Text style={styles.label}>Assumed pace (feet per minute)</Text>
              <TextInput
                accessibilityLabel="Assumed pace in feet per minute"
                keyboardType="decimal-pad"
                value={pace}
                onChangeText={setPace}
                style={styles.input}
              />
              <Text style={styles.body}>
                150 ft/min is an editable example, not your measured pace. The
                route uses minutes × assumed pace to estimate a distance.
              </Text>
              <Text accessibilityLiveRegion="polite" style={styles.result}>
                {valid
                  ? `${minutes} min × ${pace} ft/min ≈ ${converted} ft`
                  : `Choose positive minutes and a pace of 50–400 ft/min, resulting in ${LIMIT_MIN_FT}–${LIMIT_MAX_FT} ft.`}
              </Text>
              <Notice>
                Time is approximate. Your chosen pace sets this distance
                preference. Route timelines use a generic 150 ft/min
                illustration, not your measured pace.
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
            label="Include picnic tables"
            detail="Count mapped picnic tables as planned rests"
            value={tables}
            onValueChange={setTables}
          />
        </Card>
        <PrimaryButton
          label="Save preferences"
          disabled={!valid}
          onPress={() => {
            dispatch({
              type: "applyPreferences",
              ft: converted,
              requireBackrest: back,
              allowPicnicTables: tables,
              timePreference:
                mode === "minutes"
                  ? { minutes: Number(minutes), feetPerMinute: Number(pace) }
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
