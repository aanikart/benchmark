import {
  initialPlanner,
  plannerReducer,
} from "../src/features/planner/PlannerContext";
import type { PlannerState } from "../src/features/planner/PlannerContext";
const ready = (): PlannerState => {
  let s = plannerReducer(initialPlanner, { type: "setOrigin", id: "node/1" });
  s = plannerReducer(s, { type: "setDestination", id: "node/2" });
  return plannerReducer(s, { type: "submit", requestId: "before" });
};
const edit = {
  type: "applyPreferences" as const,
  ft: 450,
  requireBackrest: true,
  requireArmrests: true,
  allowPicnicTables: true,
  timePreference: { minutes: 3, feetPerMinute: 150 },
};
test("committing a preference draft changes all values atomically and invalidates stale routes", () => {
  const previous = plannerReducer(ready(), { type: "togglePreview", placeId: "node/55" });
  const s = plannerReducer(previous, edit);
  expect(s).toMatchObject({
    limitFt: 450,
    requireBackrest: true,
    requireArmrests: true,
    allowPicnicTables: true,
    timePreference: edit.timePreference,
    submitted: null,
    selectedRouteId: null,
    previewWithout: [],
    originId: "node/1",
    destinationId: "node/2",
  });
});
test("a local destination draft can be discarded without changing the submitted plan", () => {
  const source = ready();
  const draft = plannerReducer(source, {
    type: "setDestination",
    id: "node/3",
  });
  expect(draft.destinationId).toBe("node/3");
  expect(source.destinationId).toBe("node/2");
  expect(source.submitted?.requestId).toBe("before");
});
test("time metadata must agree with the distance and contain finite positive values", () => {
  const s = ready();
  for (const bad of [
    { ...edit, ft: 300 },
    { ...edit, ft: NaN },
    { ...edit, ft: 10000 },
    { ...edit, timePreference: { minutes: -3, feetPerMinute: -150 } },
    { ...edit, timePreference: { minutes: Infinity, feetPerMinute: 150 } },
  ]) {
    expect(plannerReducer(s, bad)).toBe(s);
  }
});
test("distance editing clears a previous time estimate, while preserving local evaluation behavior", () => {
  const timed = plannerReducer(ready(), edit);
  const submitted = plannerReducer(timed, { type: "submit", requestId: "new" });
  const distance = plannerReducer(submitted, { type: "setLimit", ft: 500 });
  expect(distance.timePreference).toBeUndefined();
  expect(distance.submitted).toBe(submitted.submitted);
  expect(plannerReducer(distance, { type: "setLimit", ft: NaN })).toBe(
    distance,
  );
});
