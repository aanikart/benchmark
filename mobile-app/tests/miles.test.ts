import { fmtLimit, fmtMiles, fmtMph, FT_PER_MILE, ftToM, LIMIT_MAX_FT, M_PER_MILE, mphToFtPerMinute, speakableDistances, stepLimitFt, timeLimitFt } from "../src/services/units";
import { initialPlanner, plannerReducer, prefsOf } from "../src/features/planner/PlannerContext";

test("mile labels preserve positive, sub-hundredth approaches in print and speech", () => {
  expect(fmtMiles(0)).toBe("0 mi");
  expect(fmtMiles(1)).toBe("<0.01 mi");
  expect(fmtMiles(935 * 0.3048)).toBe("0.18 mi");
  expect(fmtMiles(M_PER_MILE)).toBe("1 mi");
  expect(speakableDistances("About <0.01 mi. Then 1 mi at 2 mph.")).toBe("less than 0.01 miles. Then 1 mile at 2 miles per hour.");
});

test("distance steps and time at a pace in mph produce the same unrounded routing preference", () => {
  expect(fmtLimit(initialPlanner.limitFt)).toBe("0.06 mi");
  const next = stepLimitFt(initialPlanner.limitFt, 1);
  expect(next / FT_PER_MILE).toBeCloseTo(0.07, 10);
  const fromTime = timeLimitFt(3, 1.4)!;
  expect(fromTime).toBeCloseTo(next, 9);
  const state = plannerReducer(initialPlanner, { type: "applyPreferences", ft: fromTime,
    requireBackrest: false, allowPicnicTables: false, timePreference: { minutes: 3, feetPerMinute: mphToFtPerMinute(1.4) } });
  expect(prefsOf(state).maxStretchM).toBeCloseTo(0.07 * M_PER_MILE, 9);
  expect(fmtMph(state.timePreference!.feetPerMinute)).toBe("1.4");
});

test("new boundaries and older saved distances stay representable without reinterpreting feet as miles", () => {
  for (const ft of [200, 300, 3250, LIMIT_MAX_FT]) {
    const restored = plannerReducer(initialPlanner, { type: "setLimit", ft });
    expect(prefsOf(restored).maxStretchM).toBeCloseTo(ftToM(ft), 10);
  }
  expect(fmtLimit(200)).toBe("≈ 0.038 mi");
  expect(fmtLimit(3250)).toBe("≈ 0.616 mi");
  expect(stepLimitFt(3250, 1)).toBe(LIMIT_MAX_FT);
  expect(stepLimitFt(200, 1)).toBeCloseTo(0.04 * FT_PER_MILE, 10);
  expect(timeLimitFt(18.6, 2)).toBeCloseTo(LIMIT_MAX_FT, 9);
  for (const [minutes, mph] of [[1, 0.5], [20, 4], [3, 5], [3, NaN], [-2, 1.5]]) {
    expect(timeLimitFt(minutes, mph)).toBeNull();
  }
});
