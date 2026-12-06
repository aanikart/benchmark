import recorded from "../../data/recorded/stanford-paths.json";
import { LIMITS, RouteRejection, type LonLat, type RouteResult, type RouteStep } from "../../shared/contracts";
import { distanceM } from "../../shared/geo";
import { snapLimitM } from "../../shared/orsAdapter";

export interface CampusExtract {
  points: readonly LonLat[];
  ways: readonly (readonly [string, readonly number[]])[];
  recordedAt: string;
}

interface Link {
  to: number;
  metres: number;
  name: string;
}
interface Segment {
  a: number;
  b: number;
  name: string;
}
interface Snap extends Segment {
  point: LonLat;
  offset: number;
}

// A local tangent plane is sufficient to project onto campus-sized path segments.
// All reported metres and path weights use the same geodesic distance as the live planner.
const longitudeScale = Math.cos(37.43 * Math.PI / 180);

export function campusRouter(extract: CampusExtract) {
  const { points, recordedAt } = extract;
  const adjacency = points.map((): Link[] => []);
  const segments: Segment[] = [];
  for (const [name, nodes] of extract.ways) {
    for (let i = 1; i < nodes.length; i++) {
      const a = nodes[i - 1], b = nodes[i];
      const metres = distanceM(points[a], points[b]);
      if (metres < 0.01) continue;
      adjacency[a].push({ to: b, metres, name });
      adjacency[b].push({ to: a, metres, name });
      segments.push({ a, b, name });
    }
  }

  const components = new Int32Array(points.length).fill(-1);
  for (let seed = 0; seed < points.length; seed++) {
    if (components[seed] !== -1) continue;
    const queue = [seed];
    components[seed] = seed;
    for (let i = 0; i < queue.length; i++) {
      for (const { to } of adjacency[queue[i]]) {
        if (components[to] !== -1) continue;
        components[to] = seed;
        queue.push(to);
      }
    }
  }

  function nearbyComponents(point: LonLat, limit: number) {
    const nearest = new Map<number, Snap>();
    // This conservative angular prefilter keeps geodesic distance checks local.
    const maxSq = (limit / 110000) ** 2;
    for (const segment of segments) {
      const a = points[segment.a], b = points[segment.b];
      const dx = (b[0] - a[0]) * longitudeScale, dy = b[1] - a[1];
      const px = (point[0] - a[0]) * longitudeScale, py = point[1] - a[1];
      const fraction = Math.max(0, Math.min(1, (dx * px + dy * py) / (dx * dx + dy * dy)));
      const sq = (px - fraction * dx) ** 2 + (py - fraction * dy) ** 2;
      if (sq > maxSq) continue;
      const component = components[segment.a];
      const projected: LonLat = [a[0] + fraction * (b[0] - a[0]), a[1] + fraction * dy];
      const offset = distanceM(point, projected);
      if (offset <= limit && offset < (nearest.get(component)?.offset ?? Infinity)) {
        nearest.set(component, { ...segment, point: projected, offset });
      }
    }
    return nearest;
  }

  function leg(start: Snap, end: Snap) {
    // Split only the endpoint segments in a request-local overlay. Paths that cross on
    // the map connect only at a shared OSM node, including bridges and underpasses.
    const first = points.length, last = first + 1;
    const coordinate = (id: number) => id === first ? start.point : id === last ? end.point : points[id];
    const overlay = new Map<number, Link[]>();
    function connect(a: number, b: number, name: string) {
      const metres = distanceM(coordinate(a), coordinate(b));
      for (const [from, to] of [[a, b], [b, a]]) {
        const links = overlay.get(from) ?? [];
        links.push({ to, metres, name });
        overlay.set(from, links);
      }
    }
    for (const [id, snap] of [[first, start], [last, end]] as const) {
      connect(id, snap.a, snap.name);
      connect(id, snap.b, snap.name);
    }
    if ((start.a === end.a && start.b === end.b) || (start.a === end.b && start.b === end.a)) {
      connect(first, last, start.name);
    }
    // A* uses straight-line remaining distance as an admissible lower bound.
    const open = new Map([[first, distanceM(start.point, end.point)]]);
    const distances = new Map([[first, 0]]);
    const previous = new Map<number, { from: number; name: string }>();
    while (open.size) {
      let bestId = first, bestScore = Infinity;
      for (const [id, score] of open) {
        if (score < bestScore) { bestId = id; bestScore = score; }
      }
      if (bestId === last) break;
      open.delete(bestId);
      for (const link of [...(adjacency[bestId] ?? []), ...(overlay.get(bestId) ?? [])]) {
        const next = distances.get(bestId)! + link.metres;
        if (next >= (distances.get(link.to) ?? Infinity)) continue;
        distances.set(link.to, next);
        previous.set(link.to, { from: bestId, name: link.name });
        open.set(link.to, next + distanceM(coordinate(link.to), end.point));
      }
    }
    if (!previous.has(last)) throw new RouteRejection("NO_ROUTE");
    const path = [];
    let id = last;
    while (id !== first) {
      const { from, name } = previous.get(id)!;
      const metres = distanceM(coordinate(from), coordinate(id));
      if (metres > 0.001) path.push({ from: coordinate(from), to: coordinate(id), name, metres, junction: (adjacency[from]?.length ?? 0) > 2 });
      id = from;
    }
    return path.reverse();
  }

  return async (requested: readonly LonLat[], signal?: AbortSignal): Promise<RouteResult> => {
    if (signal?.aborted) throw Object.assign(new Error("Cancelled"), { name: "AbortError" });
    const options = requested.map((point, i) => nearbyComponents(point, snapLimitM(i, requested.length)));
    const failed = options.flatMap((snaps, i) => !snaps.size ? [i] : []);
    if (failed.length) throw new RouteRejection("NO_ROUTABLE_POINT", undefined, failed);
    // The nearest segment may be an isolated courtyard. Choose connected snaps
    // requiring the least total approach, within each individual waypoint limit.
    let snaps: Snap[] = [];
    let leastApproach = Infinity;
    for (const component of options[0].keys()) {
      const connected = options.flatMap(o => o.get(component) ?? []);
      if (connected.length !== requested.length) continue;
      const approach = connected.reduce((m, s) => m + s.offset, 0);
      if (approach < leastApproach) { snaps = connected; leastApproach = approach; }
    }
    if (!snaps.length) throw new RouteRejection("NO_ROUTE");
    const coordinates: LonLat[] = [snaps[0].point];
    const waypointIndices = [0], legMetres: number[] = [], steps: RouteStep[] = [];
    for (let i = 1; i < snaps.length; i++) {
      const path = leg(snaps[i - 1], snaps[i]);
      if (!path.length) throw new RouteRejection("COINCIDENT_SNAPS");
      let direction = 0;
      let name = "";
      let metres = 0;
      for (const [index, edge] of path.entries()) {
        const angle = Math.atan2((edge.to[0] - edge.from[0]) * longitudeScale, edge.to[1] - edge.from[1]) * 180 / Math.PI;
        const bend = (angle - direction + 540) % 360 - 180;
        const turn = edge.junction && Math.abs(bend) >= 40;
        if (!index || turn || edge.name !== name) {
          const heading = ["north", "northeast", "east", "southeast", "south", "southwest", "west", "northwest"][Math.round((angle + 360) / 45) % 8];
          const action = !index ? 'Head ' + heading : turn ? 'Turn ' + (bend > 0 ? 'right' : 'left') : 'Continue';
          steps.push({ instruction: action + ' on ' + (edge.name || 'the mapped path') + '.', distanceM: 0, legIndex: i - 1 });
        }
        const step = steps[steps.length - 1];
        step.distanceM += edge.metres;
        metres += edge.metres;
        coordinates.push(edge.to);
        name = edge.name;
        direction = angle;
      }
      legMetres.push(metres);
      waypointIndices.push(coordinates.length - 1);
    }
    if (coordinates.length > LIMITS.maxSnapshotCoordinates) throw new RouteRejection("GEOMETRY_TOO_LARGE");
    return {
      source: "campus_paths", profile: "foot-walking", coordinates, requested,
      waypointIndices, snapped: snaps.map(s => s.point), snapOffsetsM: snaps.map(s => s.offset),
      legMetres, totalMetres: legMetres.reduce((a, b) => a + b, 0), steps,
      attribution: "Downloaded campus paths · © OpenStreetMap contributors · ODbL 1.0",
      fetchedAt: recordedAt, engine: "Benchmark campus paths",
    };
  };
}

let bundledRouter: ReturnType<typeof campusRouter> | undefined;
export function routeCampusPaths(points: readonly LonLat[], signal?: AbortSignal) {
  bundledRouter ??= campusRouter(recorded as unknown as CampusExtract);
  return bundledRouter(points, signal);
}
