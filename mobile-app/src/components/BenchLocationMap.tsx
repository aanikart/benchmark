import { useMemo, useState } from "react";
import { StyleSheet, View } from "react-native";
import Svg, { Circle, Path } from "react-native-svg";
import paths from "../../data/recorded/stanford-paths.json";
import type { ContextArea, LonLat, Place } from "../../shared/contracts";
import { distanceM } from "../../shared/geo";
import { directionFrom } from "../features/planner/benchFinder";
import { placeLabel } from "../features/planner/viewModel";
import { fmtMiles } from "../services/units";
import { colors, fonts, space, type } from "../theme/tokens";
import { AppText } from "./Typography";
import { Icon, TextButton } from "./ui";

const W = 360;
const H = 166;
const graph = paths as unknown as { points: LonLat[]; ways: [string, number[]][] };

/** Draw surveyed outlines and paths in a local tangent plane. No network or map tiles. */
function drawLocator(seat: LonLat, landmark: LonLat | undefined, areas: readonly ContextArea[]) {
  const xUnit = 111_320 * Math.cos(seat[1] * Math.PI / 180);
  const yUnit = 110_574;
  const dx = landmark ? (landmark[0] - seat[0]) * xUnit : 0;
  const dy = landmark ? (landmark[1] - seat[1]) * yUnit : 0;
  const scale = Math.max(0.43, Math.abs(dx) / (W - 60), Math.abs(dy) / (H - 52));
  const project = (point: LonLat) => ({
    x: W / 2 + ((point[0] - seat[0]) * xUnit - dx / 2) / scale,
    y: H / 2 - ((point[1] - seat[1]) * yUnit - dy / 2) / scale,
  });
  type XY = ReturnType<typeof project>;
  const command = (p: XY) => `${p.x.toFixed(1)} ${p.y.toFixed(1)}`;
  const inFrame = (pts: XY[]) => pts.some(p => p.x >= 0) && pts.some(p => p.x <= W) &&
    pts.some(p => p.y >= 0) && pts.some(p => p.y <= H);
  function path(pts: XY[], close = false) {
    return inFrame(pts) ? `M${pts.map(command).join("L")}${close ? "Z" : ""}` : "";
  }
  const pixels = graph.points.map(project);
  const pathsD = graph.ways.map(([, nodes]) => path(nodes.map((i) => pixels[i]))).join("");
  const footprints = areas.filter(a => a.kind === "building").map((a) => path(a.ring.map(project), true)).join("");
  return { pathsD, footprints, bench: project(seat), origin: landmark && project(landmark) };
}

export function BenchLocationMap({ place, anchor, areas }: { place: Place; anchor?: Place; areas: readonly ContextArea[] }) {
  const [wide, setWide] = useState(false);
  const map = useMemo(() => drawLocator(place.displayCoordinate, wide ? anchor?.displayCoordinate : undefined, areas), [place, anchor, areas, wide]);
  const detail = anchor
    ? `${fmtMiles(distanceM(anchor.displayCoordinate, place.displayCoordinate))} ${directionFrom(anchor.displayCoordinate, place.displayCoordinate)} of ${placeLabel(anchor)}, straight line.`
    : `Mapped position ${place.displayCoordinate[1].toFixed(5)}°, ${place.displayCoordinate[0].toFixed(5)}°.`;
  return <View style={styles.panel}>
    <View style={styles.heading}>
      <AppText style={styles.title} accessibilityRole="header">Bench location</AppText>
      <View style={styles.north}><Icon name="arrow-up" size={13} color={colors.secondary} /><AppText style={styles.caption}>North</AppText></View>
    </View>
    <View style={styles.map} accessible accessibilityRole="image" accessibilityLabel={`Map of the bench and downloaded paths. ${detail}`}>
      <Svg width="100%" height="100%" viewBox={`0 0 ${W} ${H}`}>
        {map.footprints ? <Path d={map.footprints} fill="#d3d6c2" stroke="#b6b9a6" strokeWidth={0.8} /> : null}
        {map.pathsD ? <><Path d={map.pathsD} fill="none" stroke="#b6b49c" strokeWidth={4.2} strokeLinejoin="round" strokeLinecap="round" />
        <Path d={map.pathsD} fill="none" stroke="#fcf8e8" strokeWidth={2.4} strokeLinejoin="round" strokeLinecap="round" /></> : null}
        {map.origin ? <Circle cx={map.origin.x} cy={map.origin.y} r={6} fill="#ac6229" stroke="#fff" strokeWidth={2} /> : null}
        <Circle cx={map.bench.x} cy={map.bench.y} r={11} fill="#36543d" stroke="#fff" strokeWidth={2} />
        <Path d={`M${map.bench.x - 5} ${map.bench.y - 3}h10m-10 4h10m-8 0v3m6-3v3`} stroke="#fff" strokeWidth={1.6} fill="none" strokeLinecap="round" />
      </Svg>
    </View>
    <AppText style={styles.caption}>{detail}{wide && anchor ? " The ochre dot marks the landmark." : ""}</AppText>
    {anchor ? <View style={styles.control}><TextButton label={wide ? "Zoom to bench" : "Show search landmark"} icon={wide ? "add-circle-outline" : "expand-outline"} onPress={() => setWide(!wide)} /></View> : null}
  </View>;
}
const styles = StyleSheet.create({
  panel: { gap: space.xs },
  heading: { flexDirection: "row", gap: space.sm, alignItems: "center", justifyContent: "space-between", flexWrap: "wrap" },
  title: { fontSize: type.body, fontFamily: fonts.strong },
  north: { flexDirection: "row", alignItems: "center", gap: 2 },
  caption: { fontSize: type.caption, color: colors.secondary },
  map: { width: "100%", aspectRatio: W / H, backgroundColor: "#e6e9d9", borderRadius: 14, borderColor: colors.border, borderWidth: 1, overflow: "hidden" },
  control: { alignSelf: "flex-start" },
});
