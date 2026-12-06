import { Screen } from "../../../components/Glass";
import { useQuery, useQueryClient } from "@tanstack/react-query";
import { Stack, useLocalSearchParams, useRouter } from "expo-router";
import { useEffect, useState } from "react";
import { ScrollView, StyleSheet, View } from "react-native";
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
import { fmtFt, mToFt } from "../../../services/units";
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
  });
  const [name, setName] = useState("");
  const [note, setNote] = useState("");
  const [deleting, setDeleting] = useState(false);
  const [confirmingDelete, setConfirmingDelete] = useState(false);
  const [status, setStatus] = useState<string | null>(null);

  useEffect(() => {
    if (q.data) {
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
            Couldn't read this saved walk. Try again; it has not been deleted.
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
            This outing is no longer saved on this device.
          </Text>
          <SecondaryButton
            label="Back to your walks"
            onPress={() => router.back()}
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
            This outing was saved by a different app version. Update the app to
            open it.
          </Text>
        </View>
      </Screen>
    );
  }

  const s = row.snapshot;
  const v = outingView(s);
  const limitFt = Math.round(mToFt(s.prefs.maxStretchM));
  const origin = v.placesById.get(s.originPlaceId);
  const destination = v.placesById.get(s.destinationPlaceId);
  const dirty = name !== row.name || note !== row.note;

  const saveText = async () => {
    try {
      await updateOutingText(row.id, name, note);
      await queryClient.invalidateQueries({ queryKey: ["saved", OWNER] });
      setStatus("Changes saved on this device.");
    } catch {
      setStatus("Couldn't save changes on this device.");
    }
  };

  const remove = async () => {
    setDeleting(true);
    setStatus(null);
    try {
      await deleteOuting(row.id);
      await queryClient.invalidateQueries({ queryKey: ["saved", OWNER] });
      router.replace("/saved");
    } catch {
      setStatus(
        "Couldn't delete this walk. Your saved walk is still available; please try again.",
      );
    } finally {
      setDeleting(false);
    }
  };

  // A refresh builds a new comparison; it never silently alters this saved plan.
  const refresh = () => {
    dispatch({ type: "setLimit", ft: limitFt });
    dispatch({ type: "setRequireBackrest", value: s.prefs.requireBackrest });
    dispatch({
      type: "setAllowPicnicTables",
      value: s.prefs.allowPicnicTables,
    });
    dispatch({ type: "setOrigin", id: s.originPlaceId });
    dispatch({ type: "setDestination", id: s.destinationPlaceId });
    dispatch({ type: "submit", requestId: newRequestId() });
    router.navigate("/plan/compare");
  };

  return (
    <Screen mood="sand">
      <ScrollView
        style={styles.screen}
        contentContainerStyle={styles.content}
        keyboardShouldPersistTaps="handled"
      >
        <Stack.Screen options={{ title: "A kept walk" }} />
        <Text accessibilityRole="header" style={{ fontSize: type.title }}>
          {row.name}
        </Text>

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
          Kept {ageLabel(row.savedAt)}. This is the walk as you planned it, and
          benches or paths may have changed since.
        </Notice>

        <Box style={{ gap: space.sm }}>
          <View style={styles.head}>
            <Text style={styles.cardTitle}>The way there</Text>
            <StatusBadge fits={v.outward.analysis.withinMappedPreference} />
          </View>
          <Text style={styles.body}>
            ≈ {fmtFt(v.outward.analysis.totalMetres)} · longest gap ≈{" "}
            {fmtFt(v.outward.analysis.longestMappedStretchMetres)} · limit{" "}
            {limitFt} ft
          </Text>
        </Box>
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
                ≈ {fmtFt(v.back.analysis.totalMetres)} · longest gap ≈{" "}
                {fmtFt(v.back.analysis.longestMappedStretchMetres)}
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
                {fmtFt(
                  v.outward.analysis.totalMetres + v.back.analysis.totalMetres,
                )}{" "}
                there and back · longest gap ≈{" "}
                {fmtFt(Math.max(...v.completeStretches))}
              </Text>
              <Text style={styles.support}>
                Stretches between rests:{" "}
                {v.completeStretches.map((m) => `≈ ${fmtFt(m)}`).join(" · ")}.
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

        <SectionLabel>Its name and your note</SectionLabel>
        <TextInput
          value={name}
          onChangeText={(t) => {
            setName(t);
            setStatus(null);
          }}
          maxLength={80}
          accessibilityLabel="Name of this walk"
          style={styles.input}
        />
        <TextInput
          value={note}
          onChangeText={(t) => {
            setNote(t);
            setStatus(null);
          }}
          maxLength={LIMITS.maxNoteLength}
          multiline
          placeholder="Private note (optional)"
          placeholderTextColor={colors.secondary}
          accessibilityLabel="Private note, optional"
          style={[styles.input, { minHeight: 96, textAlignVertical: "top" }]}
        />
        {dirty ? (
          <PrimaryButton
            label="Save changes"
            disabled={!validateName(name)}
            onPress={saveText}
          />
        ) : null}
        {status ? (
          <Text style={styles.support} accessibilityLiveRegion="polite">
            {status}
          </Text>
        ) : null}

        <Text style={styles.support}>Kept on this device for now.</Text>
        {confirmingDelete ? (
          <Box style={{ gap: space.md }}>
            <Text accessibilityRole="header" style={styles.cardTitle}>
              Delete this saved walk?
            </Text>
            <Text style={styles.support}>
              This removes the saved plan and your notes from this device. This
              cannot be undone.
            </Text>
            <SecondaryButton
              label={deleting ? "Deleting…" : "Delete saved walk"}
              icon="trash-outline"
              tone="danger"
              disabled={deleting}
              onPress={remove}
            />
            <SecondaryButton
              label="Keep saved walk"
              disabled={deleting}
              onPress={() => setConfirmingDelete(false)}
            />
          </Box>
        ) : (
          <SecondaryButton
            label="Delete walk"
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
