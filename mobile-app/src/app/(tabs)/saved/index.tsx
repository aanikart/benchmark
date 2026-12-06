import { CloudLink } from "../../../components/cloud/CloudLink";
import { Screen } from "../../../components/Glass";
import { useQuery } from "@tanstack/react-query";
import { useState } from "react";
import { useWalkEntries } from "../../../services/journal/hooks";
import { dateLabel, feelings } from "../../../services/journal/types";
import { useRouter } from "expo-router";
import {
  ActivityIndicator,
  Pressable,
  ScrollView,
  StyleSheet,
  View,
} from "react-native";
import { AppText as Text } from "../../../components/Typography";
import { Ribbon } from "../../../components/Ribbon";
import {
  Card,
  Chip,
  IconTile,
  Notice,
  PageIntro,
  SecondaryButton,
  StatusBadge,
} from "../../../components/ui";
import { ageLabel, outingView } from "../../../features/outings/outingView";
import { OWNER } from "../../../features/planner/queries";
import { listOutings } from "../../../services/localStore";
import type { SavedOutingRow } from "../../../services/localStore";
import { fmtLimit, fmtMiles, mToFt } from "../../../services/units";
import { colors, space, type } from "../../../theme/tokens";

export default function SavedOutings() {
  const router = useRouter();
  const [tab, setTab] = useState<"plans" | "entries">("plans");
  const q = useQuery({
    queryKey: ["saved", OWNER],
    queryFn: listOutings,
    networkMode: "always",
  });
  const journal = useWalkEntries();
  return (
    <Screen mood="sand">
      <ScrollView
        contentContainerStyle={[
          styles.content,
          { width: "100%", maxWidth: 760, alignSelf: "center" },
        ]}
      >
        <PageIntro
          title="My walks"
          note="Plans for another day. Observations from a walk you took."
        />
        <View style={styles.chips}>
          <SecondaryButton
            label={tab === "plans" ? "✓ Plans" : "Plans"}
            onPress={() => setTab("plans")}
          />
          <SecondaryButton
            label={tab === "entries" ? "✓ Walk entries" : "Walk entries"}
            onPress={() => setTab("entries")}
          />
        </View>
        <SecondaryButton
          label="Add a walk entry"
          icon="create-outline"
          onPress={() => router.push("/walks/new")}
        />
        {tab === "plans" ? (
          <>
            <Text style={styles.support}>
              Saved plans are not completed walks. Their dates say when the plan
              was saved.
            </Text>
            {q.isPending ? (
              <ActivityIndicator accessibilityLabel="Loading plans" />
            ) : null}
            {q.isError ? (
              <Notice
                action={
                  <SecondaryButton
                    label="Retry plans"
                    onPress={() => q.refetch()}
                  />
                }
              >
                Saved plans could not be read. Walk entries remain separate.
              </Notice>
            ) : null}
            {q.data?.length === 0 ? (
              <Card style={styles.card}>
                <Text style={styles.title}>Keep a plan for later</Text>
                <Text style={styles.support}>
                  Save a route from the guide, or add a walk entry anywhere
                  without a route.
                </Text>
                <SecondaryButton
                  label="Plan a walk"
                  onPress={() => router.navigate("/plan")}
                />
              </Card>
            ) : null}
            {(q.data ?? []).map((row) => (
              <OutingCard
                key={row.id}
                row={row}
                onPress={() =>
                  router.push({
                    pathname: "/saved/[id]",
                    params: { id: row.id },
                  })
                }
              />
            ))}
          </>
        ) : (
          <>
            <Text style={styles.support}>
              Dates and feelings are reported by you. Location and completion
              are never inferred.
            </Text>
            <SecondaryButton label="Local check-ins" icon="videocam-outline" onPress={() => router.navigate("/checkins")} />
            {journal.loading ? (
              <ActivityIndicator accessibilityLabel="Loading walk entries" />
            ) : null}
            {journal.error ? <Notice>{journal.error}</Notice> : null}
            {!journal.loading && !journal.error && !journal.entries.length ? (
              <Card>
                <Text style={styles.title}>A little memory of a walk</Text>
                <Text style={styles.support}>
                  Add an entry after a walk. A note, recording, or saved plan is
                  optional.
                </Text>
              </Card>
            ) : null}
            {journal.entries.map((entry) => (
              <Card key={entry.id} style={styles.card}>
                <Text style={styles.title}>{entry.title}</Text>
                <Text style={styles.support}>
                  {dateLabel(entry.walkDate)} · walk date confirmed by you
                </Text>
                {entry.feeling ? (
                  <Text style={styles.support}>{feelings[entry.feeling]}</Text>
                ) : null}
                {entry.note ? (
                  <Text numberOfLines={3} style={styles.support}>
                    {entry.note}
                  </Text>
                ) : null}
                {entry.routeChanged ? (
                  <Chip label="Route changed by you" tone="caution" />
                ) : null}
                <SecondaryButton
                  label="Open walk entry"
                  onPress={() =>
                    router.push({
                      pathname: "/walks/[id]",
                      params: { id: entry.id },
                    })
                  }
                />
              </Card>
            ))}
          </>
        )}
        <Text style={styles.note}>
          Kept on this device. Recording links are always your choice.
        </Text>
        <CloudLink />
      </ScrollView>
    </Screen>
  );
}

function OutingCard({
  row,
  onPress,
}: {
  row: SavedOutingRow;
  onPress: () => void;
}) {
  if (!row.snapshot) {
    return (
      <Card style={styles.card}>
        <Text style={styles.title}>{row.name}</Text>
        <Text style={styles.support}>
          This plan was saved by a different app version and needs an update
          to open.
        </Text>
      </Card>
    );
  }
  const v = outingView(row.snapshot);
  const a = v.outward.analysis;
  const longest = v.completeStretches
    ? Math.max(...v.completeStretches)
    : a.longestMappedStretchMetres;
  const fits = longest <= row.snapshot.prefs.maxStretchM;
  return (
    <Pressable
      accessibilityRole="button"
      accessibilityLabel={`${row.name}. ${v.returnLabel}. About ${fmtMiles(a.totalMetres)} on the way there. Longest mapped stretch about ${fmtMiles(longest)}, ${fits ? "within" : "over"} your limit. Saved ${ageLabel(row.savedAt)}. Open`}
      onPress={onPress}
      style={({ pressed }) => [pressed && { opacity: 0.85 }]}
    >
      <Card style={styles.card}>
        <View style={styles.head}>
          <Text style={styles.title}>{row.name}</Text>
          <StatusBadge fits={fits} />
        </View>
        <View style={{ alignItems: "center" }}>
          <Ribbon
            legMetres={a.legMetres}
            preferenceM={row.snapshot.prefs.maxStretchM}
            counted={v.outward.stops.map((s) => s.counted)}
            height={28}
          />
        </View>
        <View style={styles.facts}>
          <Fact label="Longest stretch" value={fmtMiles(longest)} />
          <Fact label="Way there" value={fmtMiles(a.totalMetres)} />
          <Fact
            label="Pause every"
            value={fmtLimit(mToFt(row.snapshot.prefs.maxStretchM))}
          />
        </View>
        <View style={styles.chips}>
          <Chip
            icon={
              row.snapshot.returnMode === "walk"
                ? "return-down-back"
                : row.snapshot.returnMode === "arranged"
                  ? "checkmark-circle"
                  : "help-circle-outline"
            }
            label={v.returnLabel}
            tone={
              row.snapshot.returnMode === "undecided" ? "caution" : "neutral"
            }
          />
          <Chip icon="time-outline" label={`Plan saved ${ageLabel(row.savedAt)}`} />
        </View>
      </Card>
    </Pressable>
  );
}

function Fact({ label, value }: { label: string; value: string }) {
  return (
    <View style={styles.fact}>
      <Text style={styles.factLabel}>{label}</Text>
      <Text style={styles.factValue}>{value}</Text>
    </View>
  );
}

const styles = StyleSheet.create({
  facts: { flexDirection: "row", flexWrap: "wrap", gap: space.lg },
  fact: { gap: 1 },
  factLabel: {
    fontSize: type.caption,
    fontWeight: "700",
    color: colors.secondary,
    letterSpacing: 0.4,
  },
  factValue: {
    fontSize: type.body + 1,
    fontWeight: "600",
    fontVariant: ["tabular-nums"],
    color: colors.text,
  },
  chips: { flexDirection: "row", flexWrap: "wrap", gap: space.sm },
  screen: { flex: 1, backgroundColor: "transparent" },
  content: { padding: space.lg, gap: space.lg },
  empty: {
    flex: 1,
    backgroundColor: "transparent",
    padding: space.xl,
    gap: space.lg,
    justifyContent: "center",
    alignItems: "center",
  },
  emptyTitle: { fontSize: type.title, color: colors.text, textAlign: "center" },
  support: { fontSize: type.support, color: colors.secondary },
  card: { gap: space.md },
  head: {
    flexDirection: "row",
    flexWrap: "wrap",
    justifyContent: "space-between",
    alignItems: "center",
    gap: space.sm,
  },
  title: {
    fontSize: type.cardTitle,
    fontWeight: "800",
    color: colors.text,
    flex: 1,
  },
  note: { fontSize: 13, color: colors.secondary, textAlign: "center" },
});
