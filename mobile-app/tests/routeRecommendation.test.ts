import { recommendRoute, routeCardModel } from "../src/features/planner/viewModel";
import { candidate, place, prefs } from "./fixtures";
import type { CandidateRoute, SeatingPrefs } from "../shared/contracts";

const places = new Map([["seat", place({ id: "seat", backrest: "yes" })]]);
const direct = candidate([400], []);
const via = candidate([220, 230], ["seat"]);
const models = (routes: CandidateRoute[], p: SeatingPrefs = prefs()) => routes.map((r) => routeCardModel(r, direct, places, p, new Set()));

describe("preference-based route recommendation", () => {
  test("recommends the longer route when only it fits the rest preference", () => {
    expect(recommendRoute(models([direct, via]))?.id).toBe(via.id);
  });
  test("prefers shorter total distance when both fit", () => {
    expect(recommendRoute(models([via, direct], prefs({ maxStretchM: 500 })))?.id).toBe(direct.id);
  });
  test("does not call an over-limit route a recommendation", () => {
    expect(recommendRoute(models([direct, via], prefs({ maxStretchM: 200 })))).toBeNull();
  });
  test("handles missing alternatives and empty results", () => {
    expect(recommendRoute(models([direct]))).toBeNull();
    expect(recommendRoute([])).toBeNull();
    expect(recommendRoute(models([direct], prefs({ maxStretchM: 500 })))?.id).toBe("direct");
  });
  test("ties are stable regardless of provider order", () => {
    const a = { ...candidate([200], []), id: "a" };
    const b = { ...candidate([200], []), id: "b" };
    expect(recommendRoute(models([b, a]))?.id).toBe("a");
    expect(recommendRoute(models([a, b]))?.id).toBe("a");
  });
  test("a changed seat requirement re-evaluates the route before ranking", () => {
    const unknownPlaces = new Map([["seat", place({ id: "seat", backrest: "unknown" })]]);
    const before = routeCardModel(via, direct, unknownPlaces, prefs(), new Set());
    const after = routeCardModel(via, direct, unknownPlaces, prefs({ requireBackrest: true }), new Set());
    expect(recommendRoute([before])?.id).toBe(via.id);
    expect(recommendRoute([after])).toBeNull();
  });
  test("previewing without a rest does not preserve a stale fit", () => {
    const skipped = routeCardModel(via, direct, places, prefs(), new Set(["seat"]));
    expect(recommendRoute([skipped])).toBeNull();
  });
  test("a changed distance preference re-ranks the same candidates", () => {
    expect(recommendRoute(models([direct, via]))?.id).toBe(via.id);
    expect(recommendRoute(models([direct, via], prefs({ maxStretchM: 500 })))?.id).toBe(direct.id);
  });
  test("direct-route copy describes the plan, not an individual's capacity or seat absence", () => {
    const fit = models([direct], prefs({ maxStretchM: 500 }))[0];
    const over = models([direct])[0];
    expect(fit.tradeoff).toBe("Within your chosen distance; no rest stop planned.");
    expect(over.tradeoff).toBe("Longer than your chosen distance; no rest stop planned.");
  });
});
