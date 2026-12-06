import { useState } from "react";
import { Pressable, StyleSheet, View } from "react-native";
import type { CandidateRoute, Place } from "../../shared/contracts";
import type { RouteCardModel } from "../features/planner/viewModel";
import { fmtMiles } from "../services/units";
import { colors, fonts, space, type } from "../theme/tokens";
import { RouteMap } from "./RouteMap";
import { TaskSheet } from "./TaskSheet";
import { AppText } from "./Typography";
import { Icon, PrimaryButton, StatusBadge } from "./ui";

interface Choice { candidate: CandidateRoute; model: RouteCardModel }
export function RouteChoiceMap({ choices, initialId, placesById, onClose, onUse, onStop }: {
  choices: readonly Choice[]; initialId: string; placesById: ReadonlyMap<string, Place>;
  onClose: () => void; onUse: (id: string) => void; onStop: (id: string) => void;
}) {
  const [selected, setSelected] = useState(initialId);
  const choice = choices.find(c => c.candidate.id === selected) ?? choices[0];
  if (!choice) return null;
  const { candidate, model } = choice;
  const a = model.evaluation.analysis;
  const benchCount = model.countedStops;
  return <TaskSheet title="Routes on the map" onClose={onClose}>
    {choices.length > 1 && <View style={styles.options} accessibilityRole="radiogroup" accessibilityLabel="Show a route">
      {choices.map(({ candidate: c }) => <Pressable key={c.id} accessibilityRole="radio"
        accessibilityLabel={c.kind === "direct" ? "Direct walk" : "Via seating"}
        aria-checked={c.id === candidate.id} accessibilityState={{ checked: c.id === candidate.id }} onPress={() => setSelected(c.id)}
        style={[styles.option, c.id === candidate.id && styles.active]}>
        <Icon name={c.kind === "direct" ? "flag-outline" : "trail-sign-outline"} color={c.id === candidate.id ? colors.onAccent : colors.accentDark} />
        <AppText style={[styles.label, c.id === candidate.id && styles.activeLabel]}>{c.kind === "direct" ? "Direct walk" : "Via seating"}</AppText>
      </Pressable>)}
    </View>}
    <RouteMap key={candidate.id} candidate={candidate} placesById={placesById} countedByPlace={new Map(model.evaluation.stops.map(s => [s.placeId, s.counted]))} onStopPress={onStop} />
    <View accessibilityLiveRegion="polite" style={{ gap: space.sm }}>
      <AppText accessibilityRole="header" style={styles.title}>{model.title}</AppText>
      <StatusBadge fits={a.withinMappedPreference} />
      <AppText style={styles.summary}>{fmtMiles(a.longestMappedStretchMetres)} longest stretch · {fmtMiles(a.totalMetres)} total</AppText>
      <AppText style={styles.detail}>{benchCount ? benchCount + (benchCount === 1 ? " mapped rest stop" : " mapped rest stops") : "No intermediate rest planned"}. Seat availability and access are unconfirmed.</AppText>
    </View>
    <PrimaryButton label="Use this route" icon="footsteps-outline" onPress={() => onUse(candidate.id)} />
  </TaskSheet>;
}
const styles = StyleSheet.create({
  options: { flexDirection: "row", flexWrap: "wrap", gap: space.sm },
  option: { minHeight: 48, alignItems: "center", justifyContent: "center", flexDirection: "row", gap: space.sm,
    borderWidth: 1, borderRadius: 16, borderColor: colors.border, paddingHorizontal: space.md },
  active: { backgroundColor: colors.accentDark, borderColor: colors.accentDark },
  label: { color: colors.accentDark, fontFamily: fonts.strong, fontSize: type.support },
  activeLabel: { color: colors.onAccent },
  title: { color: colors.text, fontSize: type.cardTitle },
  summary: { color: colors.text, fontFamily: fonts.strong, fontSize: type.body },
  detail: { color: colors.secondary, fontSize: type.support },
});
