import { browseLandmark, directionFrom, findBenches } from "../src/features/planner/benchFinder";
import { distanceToWaypoint } from "../src/features/planner/guideDistance";
import { place, prefs, routed } from "./fixtures";

const origin = place({ id: "node/10", kind: "cafe", role: "landmark", name: "Campus café" });
const near = place({ id: "node/1", displayCoordinate: [-122.1699, 37.427], backrest: "unknown" });
const far = place({ id: "node/2", displayCoordinate: [-122.164, 37.427], backrest: "yes", armrest: "yes" });
const unavailable = place({ id: "node/3", tags: { access: "private" } });
const table = place({ id: "node/4", kind: "picnic_table" });

describe("bench finder", () => {
  const campus = [origin, far, table, unavailable, near];
  test("uses straight-line order while respecting access, point type, and exclusions", () => {
    expect(findBenches(campus, prefs({ allowPicnicTables: true }), origin).map((m) => m.place.id)).toEqual([near.id, far.id]);
    expect(findBenches(campus, prefs({ excludedPlaceIds: [near.id] }), origin)[0].place).toEqual(far);
  });
  test("local seat filters only match mapped affirmative attributes, and preserve required features", () => {
    expect(findBenches(campus, prefs(), origin, { armrests: true }).map((m) => m.place)).toEqual([far]);
    expect(findBenches(campus, prefs({ requireBackrest: true }), origin, { backrest: false }).map((m) => m.place)).toEqual([far]);
    expect(findBenches([near], prefs(), origin, { backrest: true })).toEqual([]);
  });
  test("handles absent origins and deterministic distance ties", () => {
    expect(findBenches([far], prefs())[0].distanceMetres).toBeNull();
    const tied = { ...near, id: "node/6" };
    expect(findBenches([tied, near], prefs(), origin).map((m) => m.place.id)).toEqual([near.id, tied.id]);
  });
  test("compass direction is relative to the selected landmark", () => {
    expect(directionFrom([0, 0], [0, 1])).toBe("N");
    expect(directionFrom([0, 0], [-1, 1])).toBe("NW");
    expect(directionFrom([0, 0], [0, 0])).toBe("");
  });
  test("the initial search anchor comes from current named, routable campus places", () => {
    expect(browseLandmark([far, origin])).toEqual(origin);
    expect(browseLandmark([far])).toBeUndefined();
    expect(browseLandmark([{ ...origin, routingPoint: null }])).toBeUndefined();
  });
});

describe("manual distance to the next mapped rest", () => {
  const route = routed([100, 150, 80], { steps: [
    { legIndex: 0, distanceM: 25, instruction: "First turn" },
    { legIndex: 0, distanceM: 75, instruction: "Second turn" },
    { legIndex: 1, distanceM: 150, instruction: "Cross field" },
    { legIndex: 2, distanceM: 80, instruction: "Follow path" },
  ] });
  test("begins at the chosen instruction and can skip a rest excluded by the user", () => {
    expect(distanceToWaypoint(route, 1, 1)).toBe(75);
    expect(distanceToWaypoint(route, 1, 2)).toBe(225);
    expect(distanceToWaypoint(route, 2, 3)).toBe(230);
    expect(distanceToWaypoint(route, 2, 1)).toBeNull();
  });
  test("declines to estimate incomplete instruction distances or invalid steps", () => {
    expect(distanceToWaypoint({ ...route, steps: route.steps.slice(1) }, 0, 1)).toBeNull();
    expect(distanceToWaypoint(route, 4, 3)).toBeNull();
    expect(distanceToWaypoint(route, 0, 4)).toBeNull();
  });
});
