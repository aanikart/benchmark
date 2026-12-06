import { Screen } from "../../../components/Glass";
import { useQuery } from "@tanstack/react-query";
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
import { fmtFt, mToFt } from "../../../services/units";
import { colors, space, type } from "../../../theme/tokens";

export default function SavedOutings() {
  const router = useRouter();
  const q = useQuery({ queryKey: ["saved", OWNER], queryFn: listOutings });

  if (q.isPending)
    return (
      <Screen mood="sand">
        <View style={styles.empty}>
          <ActivityIndicator color={colors.accent} />
          <Text style={styles.support}>Opening your walking journal…</Text>
        </View>
      </Screen>
    );

  if (q.isError) {
    return (
      <Screen mood="sand">
        <View style={styles.empty}>
          <Notice
            action={
              <SecondaryButton label="Retry" onPress={() => q.refetch()} />
            }
          >
            Couldn't read saved outings on this device.
          </Notice>
        </View>
      </Screen>
    );
  }
  if (q.data && q.data.length === 0) {
    return (
      <Screen mood="sand">
        <View style={styles.empty}>
          <IconTile
            name="book-open-page-variant-outline"
            palette="cafe"
            size={76}
          />
          <Text style={styles.emptyTitle}>Your walking journal</Text>
          <Text style={[styles.support, { textAlign: "center" }]}>
            When a route feels right, tap “Save walk” and it'll wait for you
            here.
          </Text>
          <SecondaryButton
            label="Plan a walk"
            icon="trail-sign-outline"
            onPress={() => router.navigate("/plan")}
          />
        </View>
      </Screen>
    );
  }

  return (
    <Screen mood="sand">
      <ScrollView style={styles.screen} contentContainerStyle={styles.content}>
        <PageIntro
          title="Your saved walks"
          note="Return to a familiar walk, with your choices remembered."
        />
        {(q.data ?? []).map((row) => (
          <OutingCard
            key={row.id}
            row={row}
            onPress={() =>
              router.push({ pathname: "/saved/[id]", params: { id: row.id } })
            }
          />
        ))}
        <Text style={styles.note}>Saved on this device.</Text>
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
          This outing was saved by a different app version and needs an update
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
      accessibilityLabel={`${row.name}. ${v.returnLabel}. About ${fmtFt(a.totalMetres)} on the way there. Longest mapped stretch about ${fmtFt(longest)}, ${fits ? "within" : "over"} your limit. Saved ${ageLabel(row.savedAt)}. Open`}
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
            counted={v.outward.stops.map((s) => s.counted)}
            height={28}
          />
        </View>
        <View style={styles.facts}>
          <Fact label="Longest stretch" value={fmtFt(longest)} />
          <Fact label="Way there" value={fmtFt(a.totalMetres)} />
          <Fact
            label="Pause every"
            value={`${Math.round(mToFt(row.snapshot.prefs.maxStretchM))} ft`}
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
          <Chip icon="time-outline" label={`Kept ${ageLabel(row.savedAt)}`} />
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
