import { useWalkEntries } from "../../../services/journal/hooks";
import { dateLabel } from "../../../services/journal/types";
import { Screen } from "../../../components/Glass";
import { useQuery, useQueryClient } from "@tanstack/react-query";
import {
  Stack,
  useLocalSearchParams,
  usePreventRemove,
  useRouter,
} from "expo-router";
import { useEffect, useRef, useState } from "react";
import { Alert, Platform, ScrollView, StyleSheet, View } from "react-native";
import {
  AppText as Text,
  AppTextInput as TextInput,
} from "../../../components/Typography";
import { LIMITS } from "../../../../shared/contracts";
import { RouteTimeline } from "../../../components/RouteTimeline";
import {
  Attribution,
  Box,
  Notice,
  PrimaryButton,
  SecondaryButton,
  SectionLabel,
  StatusBadge,
  TextButton,
} from "../../../components/ui";
import { ageLabel, outingView } from "../../../features/outings/outingView";
import { usePlanner } from "../../../features/planner/PlannerContext";
import { OWNER } from "../../../features/planner/queries";
import { placeLabel } from "../../../features/planner/viewModel";
import {
  deleteOuting,
  getOuting,
  updateOutingText,
  validateName,
} from "../../../services/localStore";
import { newRequestId } from "../../../services/outingApi";
import { fmtLimit, fmtMiles, mToFt } from "../../../services/units";
import { colors, minTarget, radius, space, type } from "../../../theme/tokens";

export default function SavedOutingDetail() {
  const router = useRouter();
  const queryClient = useQueryClient();
  const { dispatch } = usePlanner();
  const { id } = useLocalSearchParams<{ id: string }>();
  const q = useQuery({
    queryKey: ["saved", OWNER, id],
    queryFn: () => getOuting(id!),
    enabled: !!id,
    networkMode: "always",
  });
  const journal = useWalkEntries();
  const [dismissed, setDismissed] = useState(false);
  const prior = journal.entries.find(
    (entry) => entry.planId === id && entry.note.trim(),
  );
  const [name, setName] = useState("");
  const [note, setNote] = useState("");
  const [deleting, setDeleting] = useState(false);
  const [saving, setSaving] = useState(false);
  const [leaving, setLeaving] = useState(false);
  const [confirmingDelete, setConfirmingDelete] = useState(false);
  const [status, setStatus] = useState<string | null>(null);
  const operation = useRef(false);
  const baseline = useRef<{ id: string; name: string; note: string } | null>(
    null,
  );
  const dirty =
    !!baseline.current &&
    (name !== baseline.current.name || note !== baseline.current.note);
  const dirtyRef = useRef(dirty);
  dirtyRef.current = dirty;
  const disablePrevention = usePreventRemove(
    (dirty || saving || deleting) && !leaving,
    ({ repeat }) => {
      if (operation.current) return;
      const discard = () => {
        setLeaving(true);
        repeat();
      };
      if (Platform.OS === "web") {
        if (
          window.confirm(
            "Discard your unsaved plan changes? The saved plan will remain.",
          )
        )
          discard();
      } else {
        Alert.alert(
          "Discard unsaved plan changes?",
          "The saved plan will remain.",
          [
            { text: "Keep editing", style: "cancel" },
            { text: "Discard changes", style: "destructive", onPress: discard },
          ],
        );
      }
    },
  );

  useEffect(() => {
    setDismissed(false);
    setConfirmingDelete(false);
    setStatus(null);
    setLeaving(false);
  }, [id]);

  useEffect(() => {
    if (q.data && (baseline.current?.id !== q.data.id || !dirtyRef.current)) {
      baseline.current = {
        id: q.data.id,
        name: q.data.name,
        note: q.data.note,
      };
      setName(q.data.name);
      setNote(q.data.note);
    }
  }, [q.data]);

  if (q.isPending)
    return (
      <Screen mood="sand">
        <View style={styles.center}>
          <Text style={styles.body}>Loading…</Text>
        </View>
      </Screen>
    );
  if (q.isError)
    return (
      <Screen mood="sand">
        <View style={styles.center}>
          <Notice
            action={
              <SecondaryButton label="Retry" onPress={() => q.refetch()} />
            }
          >
            Couldn't read this saved plan. Try again; it has not been deleted.
          </Notice>
        </View>
      </Screen>
    );
  const row = q.data;
  if (!row) {
    return (
      <Screen mood="sand">
        <View style={styles.center}>
          <Text style={styles.body}>
            This plan is no longer saved on this device.
          </Text>
          <SecondaryButton
            label="Back to your walks"
            onPress={() =>
              router.canGoBack() ? router.back() : router.replace("/saved")
            }
          />
        </View>
      </Screen>
    );
  }
  if (!row.snapshot) {
    return (
      <Screen mood="sand">
        <View style={styles.center}>
          <Text style={styles.body}>
            This plan was saved by a different app version. Update the app to
            open it.
          </Text>
        </View>
      </Screen>
    );
  }

  const s = row.snapshot;
  const v = outingView(s);
  const limitFt = mToFt(s.prefs.maxStretchM);
  const origin = v.placesById.get(s.originPlaceId);
  const destination = v.placesById.get(s.destinationPlaceId);
  const saveText = async () => {
    if (operation.current) return;
    operation.current = true;
    setSaving(true);
    try {
      await updateOutingText(row.id, name, note);
      baseline.current = { id: row.id, name: name.trim(), note };
      dirtyRef.current = false;
      setName(name.trim());
      await queryClient.invalidateQueries({ queryKey: ["saved", OWNER] });
      setStatus("Changes saved on this device.");
    } catch {
      setStatus("Couldn't save changes on this device.");
    } finally {
      operation.current = false;
      setSaving(false);
    }
  };

  const remove = async () => {
    if (operation.current) return;
    operation.current = true;
    setDeleting(true);
    setStatus(null);
    try {
      await deleteOuting(row.id);
      await queryClient.invalidateQueries({ queryKey: ["saved", OWNER] });
      setLeaving(true);
      disablePrevention();
      router.replace("/saved");
    } catch {
      setStatus(
        "Couldn't delete this plan. Your saved plan is still available; please try again.",
      );
    } finally {
      operation.current = false;
      setDeleting(false);
    }
  };

  // A refresh builds a new comparison; it never silently alters this saved plan.
  const prepare = () => dispatch({ type: "restorePlan", snapshot: s });
  const refresh = () => {
    prepare();
    dispatch({ type: "submit", requestId: newRequestId() });
    router.navigate("/plan/compare");
  };

  return (
    <Screen mood="sand">
      <ScrollView
        pointerEvents={saving || deleting ? "none" : "auto"}
        style={styles.screen}
        contentContainerStyle={styles.content}
        keyboardShouldPersistTaps="handled"
      >
        <Stack.Screen options={{ title: "Saved plan" }} />
        <Text accessibilityRole="header" style={{ fontSize: type.title }}>
          {row.name}
        </Text>

        {prior && !dismissed ? (
          <Box style={{ gap: space.md }}>
            <Text accessibilityRole="header" style={styles.cardTitle}>
              Your note from {dateLabel(prior.walkDate)}
            </Text>
            <Text selectable style={styles.body}>
              {prior.note}
            </Text>
            {prior.routeChanged ? (
              <Text style={styles.support}>
                You reported changing the route on that walk.
              </Text>
            ) : null}
            <Text style={styles.support}>
              Your preferences stay the same until you change them.
            </Text>
            <SecondaryButton
              label="Keep my preferences and plan again"
              onPress={refresh}
            />
            <SecondaryButton
              label="Review rest preferences"
              onPress={() => {
                prepare();
                router.push({
                  pathname: "/plan/preferences",
                  params: { returnTo: "plan" },
                });
              }}
            />
            <TextButton
              label="Dismiss this reminder"
              onPress={() => setDismissed(true)}
            />
          </Box>
        ) : null}
        <SecondaryButton
          label="Add a walk note"
          icon="create-outline"
          onPress={() =>
            router.push({ pathname: "/walks/new", params: { planId: row.id } })
          }
        />
        <Notice
          icon="leaf-outline"
          action={
            <SecondaryButton
              label="Plan again"
              icon="refresh"
              onPress={refresh}
            />
          }
        >
          Plan saved {ageLabel(row.savedAt)}; this is not a walk date. This is
          the route as you planned it, and benches or paths may have changed
          since.
        </Notice>

        <Box style={{ gap: space.sm }}>
          <View style={styles.head}>
            <Text style={styles.cardTitle}>The way there</Text>
            <StatusBadge fits={v.outward.analysis.withinMappedPreference} />
          </View>
          <Text style={styles.body}>
            ≈ {fmtMiles(v.outward.analysis.totalMetres)} · longest gap ≈{" "}
            {fmtMiles(v.outward.analysis.longestMappedStretchMetres)} · limit{" "}
            {fmtLimit(limitFt)}
          </Text>
        </Box>
        {s.prefs.requireArmrests || s.prefs.requireBackrest ? <Text style={styles.support}>
          Planned rests require {[s.prefs.requireBackrest && "a mapped backrest", s.prefs.requireArmrests && "mapped armrests"].filter(Boolean).join(" and ")}.
        </Text> : null}
        <RouteTimeline
          candidate={s.outward}
          evaluation={v.outward}
          placesById={v.placesById}
          startLabel={placeLabel(origin)}
          endLabel={placeLabel(destination)}
        />

        <SectionLabel>The way home</SectionLabel>
        {s.returnRoute && v.back && v.completeStretches ? (
          <>
            <Box style={{ gap: space.sm }}>
              <View style={styles.head}>
                <Text style={styles.cardTitle}>The way home</Text>
                <StatusBadge fits={v.back.analysis.withinMappedPreference} />
              </View>
              <Text style={styles.body}>
                ≈ {fmtMiles(v.back.analysis.totalMetres)} · longest gap ≈{" "}
                {fmtMiles(v.back.analysis.longestMappedStretchMetres)}
              </Text>
            </Box>
            <RouteTimeline
              candidate={s.returnRoute}
              evaluation={v.back}
              placesById={v.placesById}
              startLabel={placeLabel(destination)}
              endLabel={placeLabel(origin)}
            />
            <Box style={{ gap: space.sm }}>
              <View style={styles.head}>
                <Text style={styles.cardTitle}>There and back</Text>
                <StatusBadge
                  fits={Math.max(...v.completeStretches) <= s.prefs.maxStretchM}
                />
              </View>
              <Text style={styles.body}>
                ≈{" "}
                {fmtMiles(
                  v.outward.analysis.totalMetres + v.back.analysis.totalMetres,
                )}{" "}
                there and back · longest gap ≈{" "}
                {fmtMiles(Math.max(...v.completeStretches))}
              </Text>
              <Text style={styles.support}>
                Stretches between rests:{" "}
                {v.completeStretches.map((m) => `≈ ${fmtMiles(m)}`).join(" · ")}.
                No rest is counted at the destination, so the last stretch in
                and the first stretch out add up.
              </Text>
            </Box>
          </>
        ) : (
          <Box>
            <Text style={styles.body}>{v.returnLabel}</Text>
            <Text style={styles.support}>
              {s.returnMode === "arranged"
                ? "No walking-back distance is calculated. Nothing has been booked by this app."
                : "This is an outward-only draft, not a complete round trip."}
            </Text>
          </Box>
        )}

        <SectionLabel>Plan name and reminder</SectionLabel>
        <TextInput
          editable={!saving && !deleting}
          value={name}
          onChangeText={(t) => {
            setName(t);
            setStatus(null);
          }}
          maxLength={80}
          accessibilityLabel="Plan name"
          style={styles.input}
        />
        <TextInput
          editable={!saving && !deleting}
          value={note}
          onChangeText={(t) => {
            setNote(t);
            setStatus(null);
          }}
          maxLength={LIMITS.maxNoteLength}
          multiline
          placeholder="Plan note (optional)"
          placeholderTextColor={colors.secondary}
          accessibilityLabel="Plan note, optional"
          style={[styles.input, { minHeight: 96, textAlignVertical: "top" }]}
        />
        {dirty ? (
          <PrimaryButton
            label="Save changes"
            disabled={!validateName(name) || deleting}
            busy={saving}
            onPress={saveText}
          />
        ) : null}
        {status ? (
          <Text style={styles.support} accessibilityLiveRegion="polite">
            {status}
          </Text>
        ) : null}

        <Text style={styles.support}>Plan saved on this device.</Text>
        {confirmingDelete ? (
          <Box style={{ gap: space.md }}>
            <Text accessibilityRole="header" style={styles.cardTitle}>
              Delete this saved plan?
            </Text>
            <Text style={styles.support}>
              This removes this plan and its plan note. Walk entries and
              recordings remain. This cannot be undone.
            </Text>
            <SecondaryButton
              label={deleting ? "Deleting…" : "Delete saved plan"}
              icon="trash-outline"
              tone="danger"
              disabled={deleting}
              onPress={remove}
            />
            <SecondaryButton
              label="Keep saved plan"
              disabled={deleting}
              onPress={() => setConfirmingDelete(false)}
            />
          </Box>
        ) : (
          <SecondaryButton
            label="Delete saved plan"
            icon="trash-outline"
            tone="danger"
            onPress={() => setConfirmingDelete(true)}
          />
        )}
        <Attribution lines={s.attribution} />
      </ScrollView>
    </Screen>
  );
}

const styles = StyleSheet.create({
  screen: { flex: 1, backgroundColor: "transparent" },
  content: { padding: space.lg, paddingBottom: space.xxl, gap: space.md },
  center: {
    flex: 1,
    padding: space.xl,
    gap: space.lg,
    justifyContent: "center",
    backgroundColor: "transparent",
  },
  body: { fontSize: type.body, color: colors.text },
  support: { fontSize: type.support, color: colors.secondary },
  head: {
    flexDirection: "row",
    flexWrap: "wrap",
    justifyContent: "space-between",
    alignItems: "center",
    gap: space.sm,
  },
  cardTitle: {
    fontSize: type.cardTitle,
    fontWeight: "800",
    letterSpacing: 0.5,
    color: colors.text,
  },
  input: {
    minHeight: minTarget,
    borderWidth: 1.5,
    borderColor: colors.border,
    borderRadius: radius,
    backgroundColor: colors.surface,
    paddingHorizontal: space.lg,
    paddingVertical: space.md,
    fontSize: type.body,
    color: colors.text,
  },
});
