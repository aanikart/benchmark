import {
  segmentBounds,
  comparisonMessage,
  comparisonExport,
  emptySetup,
  type CheckIn,
} from "../src/services/checkins/types";
const clip: CheckIn = {
  id: "a",
  title: "Reference",
  createdAt: "2026-12-05",
  videoUri: "private-video",
  photoUri: "private-photo",
  duration: 12,
  start: 1,
  end: 10,
  referenceId: null,
  setup: { ...emptySetup },
  note: "My observation",
  bookmark: 4,
};
test("segment boundaries stay within available video", () => {
  expect(segmentBounds(-3, 50, 12)).toEqual({ start: 0, end: 12 });
  expect(segmentBounds(20, 2, 12)).toEqual({ start: 11.9, end: 12 });
  expect(segmentBounds(NaN, NaN, 0)).toEqual({ start: 0, end: 0 });
});
test("matching notes never claim verified comparability", () => {
  expect(comparisonMessage(clip, clip)).toContain("have not been verified");
  expect(
    comparisonMessage(clip, {
      ...clip,
      setup: { ...clip.setup, orientation: "Portrait" },
    }),
  ).toContain("conditions differ");
});
test("export contains chosen personal context, without private media URIs", () => {
  const value = comparisonExport(clip);
  expect(value).toContain("My observation");
  expect(value).not.toContain("private-video");
  expect(value).not.toContain("private-photo");
  expect(value).toContain("No reference recording selected.");
  expect(value).toContain("Selected section: 1.0 to 10.0 seconds");
  expect(value).toContain("Bookmarked moment: 4.0 seconds");
  expect(value).toContain("Videos and setup photos are not included");
  expect(value).not.toContain("videoUri");
});

test("paired export includes distinct recording labels and notes", () => {
  const value = comparisonExport(
    { ...clip, title: "Later clip", note: "Today felt different" },
    clip,
  );
  expect(value).toContain("THIS CHECK-IN\nLater clip");
  expect(value).toContain("REFERENCE RECORDING\nReference");
  expect(value).toContain("Today felt different");
});

test("joint display omits uncertain, missing and out-of-frame points", () => {
  const {
    visiblePoint,
    visibleEdges,
  } = require("../src/services/checkins/landmarks");
  expect(visiblePoint({ x: 0.5, y: 0.5, visibility: 0.9, presence: 0.9 })).toBe(
    true,
  );
  for (const p of [
    undefined,
    { x: 0.5, y: 0.5, visibility: 0.74 },
    { x: NaN, y: 0.5, visibility: 1 },
    { x: 1.1, y: 0.5, visibility: 1 },
    { x: 0.5, y: 0.5, visibility: 0.9, presence: 0.2 },
  ])
    expect(visiblePoint(p)).toBe(false);
  const points = Array.from({ length: 33 }, () => ({
    x: 0.5,
    y: 0.5,
    visibility: 1,
  }));
  expect(visibleEdges(points, "Knee")).toHaveLength(4);
  points[25].visibility = 0.1;
  expect(visibleEdges(points, "Knee")).toEqual([
    [24, 26],
    [26, 28],
  ]);
});
