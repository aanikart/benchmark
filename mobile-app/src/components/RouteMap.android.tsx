import { useMemo, useState } from "react";
import { ScrollView, StyleSheet, View } from "react-native";
import Svg, { Circle, G, Path, Polyline, Text as SvgText } from "react-native-svg";
import type { CandidateRoute, LonLat, Place } from "../../shared/contracts";
import graph from "../../data/recorded/stanford-paths.json";
import { placeLabel } from "../features/planner/viewModel";
import { colors, space } from "../theme/tokens";
import { AppText } from "./Typography";
import { SecondaryButton } from "./ui";

// A georeferenced campus path map works in standalone Android without a Google Maps key.
export function RouteMap({ candidate, placesById, countedByPlace, onStopPress, expanded = false }: {
  candidate: CandidateRoute; placesById: ReadonlyMap<string, Place>; countedByPlace: ReadonlyMap<string, boolean>;
  onStopPress: (id: string) => void; expanded?: boolean;
}) {
  const [selected, setSelected] = useState<number | null>(null);
  const stops = candidate.stopPlaceIds.map(id => placesById.get(id));
  const geometry = useMemo(() => {
    const line = candidate.route.coordinates;
    const bounds = [...line, ...candidate.stopPlaceIds.flatMap(id => {
      const p = placesById.get(id); return p ? [p.displayCoordinate] : [];
    })];
    const lons = bounds.map(p => p[0]), lats = bounds.map(p => p[1]);
    const west = Math.min(...lons), east = Math.max(...lons), south = Math.min(...lats), north = Math.max(...lats);
    const focus = selected === null ? null : placesById.get(candidate.stopPlaceIds[selected])?.displayCoordinate;
    const cx = focus?.[0] ?? (west + east) / 2, cy = focus?.[1] ?? (north + south) / 2;
    const scale = focus ? 260000 : Math.min(290 / Math.max(.00005, (east - west) * .794), 250 / Math.max(.00005, north - south));
    const project = (point: readonly number[]) => [180 + (point[0] - cx) * .794 * scale, 158 - (point[1] - cy) * scale];
    const background: string[] = [];
    for (const [, indices] of graph.ways as [string, number[]][]) {
      const path = indices.map(i => project(graph.points[i]));
      if (!path.some(([x, y]) => x >= -30 && x <= 390 && y >= -30 && y <= 350)) continue;
      background.push("M" + path.map(([x, y]) => x.toFixed(1) + "," + y.toFixed(1)).join("L"));
    }
    return { project, background: background.join(""), line: line.map(p => project(p).join(",")).join(" ") };
  }, [candidate, placesById, selected]);
  const marker = (point: LonLat, label: string, fill: string) => {
    const [x, y] = geometry.project(point);
    return <G key={label}><Circle cx={x} cy={y} r={10} fill={fill} stroke={colors.surface} strokeWidth={2} />
      <SvgText x={x} y={y + 4} textAnchor="middle" fontSize={11} fontWeight="bold" fill="white">{label}</SvgText></G>;
  };
  const line = candidate.route.coordinates;
  return <View style={[styles.map, expanded && { flex: 1 }]}>
    <Svg width="100%" style={{ flex: 1 }} viewBox="0 0 360 316" accessibilityLabel="North-up map of the selected route and downloaded campus paths">
      <Path d={geometry.background} fill="none" stroke="#C8C3B4" strokeWidth={1.8} />
      <Polyline points={geometry.line} fill="none" stroke={colors.surface} strokeWidth={7} strokeLinejoin="round" />
      <Polyline points={geometry.line} fill="none" stroke={colors.accentDark} strokeWidth={3.5} strokeLinejoin="round" />
      {marker(line[0], "S", colors.text)}
      {marker(line[line.length - 1], "D", colors.text)}
      {stops.map((p, i) => p && marker(p.displayCoordinate, String(i + 1), countedByPlace.get(p.id) ? colors.accent : colors.cautionText))}
    </Svg>
    <AppText style={styles.key}>North up  ·  S  Start   D  Destination</AppText>
    {expanded && stops.length > 0 ? <ScrollView style={styles.stopList} contentContainerStyle={{ gap: space.xs }}>
      {stops.map((p, i) => p && <SecondaryButton key={p.id} label={selected === i ? 'About stop ' + (i + 1) : 'Focus stop ' + (i + 1) + ' · ' + placeLabel(p)}
        icon={selected === i ? "information-circle-outline" : "locate-outline"} onPress={() => selected === i ? onStopPress(p.id) : setSelected(i)} />)}
    </ScrollView> : null}
    <AppText style={styles.key}>Paths © OpenStreetMap contributors</AppText>
  </View>;
}
const styles = StyleSheet.create({
  map: { height: 240, backgroundColor: colors.surfaceTint, borderRadius: 16, overflow: "hidden", padding: space.sm },
  key: { fontSize: 14, color: colors.secondary, textAlign: "center" },
  stopList: { flexGrow: 0, maxHeight: 120 },
});
