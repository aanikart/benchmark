import { useMemo, useRef, useState } from "react";
import { StyleSheet, View } from "react-native";
import { AppText as Text } from "./Typography";
import type { CandidateRoute, Place } from "../../shared/contracts";
import { placeLabel } from "../features/planner/viewModel";
import { colors } from "../theme/tokens";

/** Browser map: original ORS geometry over ordinary, browser-cached OSM tiles.
 * Only visible tiles are requested. The geometry/markers remain if tiles fail.
 */
export function RouteMap({ candidate, placesById, countedByPlace, onStopPress, expanded = false }: {
  candidate: CandidateRoute;
  placesById: ReadonlyMap<string, Place>;
  countedByPlace: ReadonlyMap<string, boolean>;
  onStopPress: (placeId: string) => void;
  expanded?: boolean;
}) {
  const [size, setSize] = useState({ width: 600, height: 300 });
  const [zoomOffset, setZoomOffset] = useState(0);
  const [pan, setPan] = useState({ x: 0, y: 0 });
  const [tileError, setTileError] = useState(false);
  const drag = useRef<{ x: number; y: number; panX: number; panY: number } | null>(null);
  const world = ([lon, lat]: readonly number[]) => {
    const sin = Math.sin(Math.max(-85, Math.min(85, lat)) * Math.PI / 180);
    return { x: (lon + 180) / 360, y: 0.5 - Math.log((1 + sin) / (1 - sin)) / (4 * Math.PI) };
  };
  const points = useMemo(() => candidate.route.coordinates.map(world), [candidate]);
  const bounds = [...points, ...candidate.stopPlaceIds.flatMap((id) => { const p = placesById.get(id); return p ? [world(p.displayCoordinate)] : []; })];
  const xs = bounds.map((p) => p.x), ys = bounds.map((p) => p.y);
  const minX = Math.min(...xs), maxX = Math.max(...xs), minY = Math.min(...ys), maxY = Math.max(...ys);
  const { width, height } = size;
  const fitZoom = Math.floor(Math.log2(Math.min((width - 80) / (256 * Math.max(0.000001, maxX - minX)), (height - 80) / (256 * Math.max(0.000001, maxY - minY)))));
  const zoom = Math.max(1, Math.min(19, fitZoom + zoomOffset));
  const scale = 256 * 2 ** zoom;
  const left = ((minX + maxX) / 2) * scale - width / 2 - pan.x;
  const top = ((minY + maxY) / 2) * scale - height / 2 - pan.y;
  const screen = (p: { x: number; y: number }) => ({ x: p.x * scale - left, y: p.y * scale - top });
  const projected = points.map(screen);
  const tiles = [];
  for (let x = Math.floor(left / 256); x <= Math.floor((left + width) / 256); x++) {
    for (let y = Math.floor(top / 256); y <= Math.floor((top + height) / 256); y++) {
      if (x >= 0 && y >= 0 && x < 2 ** zoom && y < 2 ** zoom) tiles.push({ x, y });
    }
  }
  const marker = (p: { x: number; y: number }, label: string, fill: string) => <g key={label}>
    <circle cx={p.x} cy={p.y} r={13} fill={fill} stroke="white" strokeWidth={3} />
    <text x={p.x} y={p.y + 4} textAnchor="middle" fill="white" fontSize={12} fontFamily="sans-serif" fontWeight="bold">{label}</text>
  </g>;
  const buttonStyle = { minWidth: 48, minHeight: 48, border: `1px solid ${colors.border}`, borderRadius: 10, background: colors.surface, color: colors.text, cursor: "pointer", fontSize: 20 };
  return <View style={[styles.frame, expanded && { height: "100%" }]} onLayout={(e) => setSize({ width: Math.max(150, e.nativeEvent.layout.width), height: Math.max(150, e.nativeEvent.layout.height) })}>
    <svg width="100%" height="100%" viewBox={`0 0 ${width} ${height}`} role="img" tabIndex={0} onKeyDown={(e) => { const delta: Record<string, [number, number]> = { ArrowLeft: [50, 0], ArrowRight: [-50, 0], ArrowUp: [0, 50], ArrowDown: [0, -50] }; if (delta[e.key]) { e.preventDefault(); const [x, y] = delta[e.key]; setPan((p) => ({ x: p.x + x, y: p.y + y })); } }} aria-label="Selected route map. Start S, destination D, and numbered mapped stops. Drag or use arrow keys to pan. Written instructions remain available." style={{ display: "block", background: colors.surfaceTint, touchAction: "none" }}
      onPointerDown={(e) => { drag.current = { x: e.clientX, y: e.clientY, panX: pan.x, panY: pan.y }; e.currentTarget.setPointerCapture(e.pointerId); }}
      onPointerMove={(e) => { if (drag.current) setPan({ x: drag.current.panX + e.clientX - drag.current.x, y: drag.current.panY + e.clientY - drag.current.y }); }}
      onPointerUp={() => { drag.current = null; }} onPointerCancel={() => { drag.current = null; }}>
      {tiles.map(({ x, y }) => <image key={`${zoom}/${x}/${y}`} href={`https://tile.openstreetmap.org/${zoom}/${x}/${y}.png`} x={x * 256 - left} y={y * 256 - top} width={256} height={256} onError={() => setTileError(true)} />)}
      <polyline points={projected.map((p) => `${p.x},${p.y}`).join(" ")} fill="none" stroke="white" strokeWidth={8} strokeLinejoin="round" />
      <polyline points={projected.map((p) => `${p.x},${p.y}`).join(" ")} fill="none" stroke={colors.accentDark} strokeWidth={4} strokeLinejoin="round" />
      {marker(projected[0], "S", colors.text)}
      {marker(projected[projected.length - 1], "D", colors.text)}
      {candidate.stopPlaceIds.map((id, i) => {
        const p = placesById.get(id); if (!p) return null;
        return marker(screen(world(p.displayCoordinate)), String(i + 1), countedByPlace.get(id) ? colors.accent : colors.cautionText);
      })}
    </svg>
    <div style={{ position: "absolute", left: 12, top: 12, display: "flex", gap: 6 }}>
      <button type="button" aria-label="Zoom map in" style={buttonStyle} onClick={() => { setZoomOffset((n) => Math.min(19 - fitZoom, n + 1)); setPan({ x: 0, y: 0 }); }}>+</button>
      <button type="button" aria-label="Zoom map out" style={buttonStyle} onClick={() => { setZoomOffset((n) => Math.max(1 - fitZoom, n - 1)); setPan({ x: 0, y: 0 }); }}>−</button>
    </div>
    <div style={{ position: "absolute", bottom: 26, left: 12, display: "flex", flexWrap: "wrap", gap: 6, maxWidth: "85%" }}>
      {candidate.stopPlaceIds.map((id, i) => <button key={id} type="button" style={{ ...buttonStyle, fontSize: 14, padding: "8px 12px" }} onClick={() => onStopPress(id)}>{i + 1}. {placeLabel(placesById.get(id))} · {countedByPlace.get(id) ? "planned rest" : "not counted"}</button>)}
    </div>
    <a href="https://www.openstreetmap.org/copyright" target="_blank" rel="noreferrer" style={{ position: "absolute", bottom: 0, right: 0, fontSize: 12, padding: "4px 8px", color: colors.text, background: colors.surface }}>© OpenStreetMap contributors</a>
    {tileError ? <View style={styles.error}><Text style={{ color: colors.text, fontSize: 14 }}>Some map tiles are unavailable. The selected route line is still shown.</Text></View> : null}
  </View>;
}
const styles = StyleSheet.create({
  frame: { height: 260, overflow: "hidden", borderRadius: 16, backgroundColor: colors.surfaceTint },
  error: { position: "absolute", top: 64, left: 12, right: 12, padding: 8, backgroundColor: colors.surface, borderRadius: 8 },
});
