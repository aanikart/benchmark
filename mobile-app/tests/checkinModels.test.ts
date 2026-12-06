import {
  segmentBounds,
  comparisonMessage,
  comparisonExport,
  emptySetup,
  normalizeCheckIn,
  setupDifferences,
  validRecordedOn,
  formatRecordedOn,
  checkInDateSummary,
  rememberedMoment,
  sourceTimeAtElapsed,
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
test("unknown setup fields never count as matches", () => {
  const fields = setupDifferences(clip, clip);
  expect(fields.every((f) => f.status === "unknown")).toBe(true);
  expect(comparisonMessage(clip, clip)).toContain("not fully recorded");
  const explicit: CheckIn = {
    ...clip,
    schemaVersion: 2,
    setupNotesConfirmed: true,
    setup: {
      placement: "Shelf, 1×",
      direction: "Left to right",
      orientation: "Portrait",
      context: "Usual shoes",
    },
  };
  expect(comparisonMessage(explicit, explicit)).toContain(
    "have not been verified",
  );
  const other = {
    ...explicit,
    setup: {
      ...explicit.setup,
      orientation: "Landscape" as const,
      context: "",
    },
  };
  expect(
    setupDifferences(explicit, other).map((f) => [f.key, f.status]),
  ).toEqual([
    ["placement", "same"],
    ["direction", "same"],
    ["orientation", "different"],
    ["context", "unknown"],
  ]);
  expect(comparisonMessage(explicit, other)).toContain(
    "1 recorded setup difference; 1 field not fully recorded",
  );
});
test("legacy choices survive normalization and unrelated edits without false confirmation", () => {
  const legacy: CheckIn = {
    ...clip,
    setup: {
      ...clip.setup,
      direction: "Right to left",
      orientation: "Portrait",
    },
  };
  const read = normalizeCheckIn(legacy);
  expect(read.setup).toEqual(legacy.setup);
  expect(read.recordedOn).toBeNull();
  expect(read.setupNotesConfirmed).toBe(false);
  const edited = normalizeCheckIn({
    ...read,
    schemaVersion: 2,
    note: "Changed my note",
  });
  expect(edited.setup).toEqual(legacy.setup);
  expect(edited.setupNotesConfirmed).toBe(false);
  expect(
    setupDifferences(edited, edited).find((f) => f.key === "direction")?.status,
  ).toBe("unconfirmed");
  expect(
    normalizeCheckIn({ ...edited, setupNotesConfirmed: true })
      .setupNotesConfirmed,
  ).toBe(true);
});
test("import time never becomes recording date", () => {
  expect(formatRecordedOn(clip)).toBe("Unknown");
  expect(checkInDateSummary(clip)).toContain(
    "Recorded on: Unknown · Added on:",
  );
  expect(comparisonExport(clip)).toContain(
    "Recorded on (confirmed by you): Unknown",
  );
  expect(comparisonExport(clip)).toContain("Added on:");
  expect(validRecordedOn("2024-02-29")).toBe(true);
  for (const date of [
    "2025-02-29",
    "2026-13-01",
    "2026-2-1",
    "2026-02-31",
    "tomorrow",
    "",
  ])
    expect(validRecordedOn(date)).toBe(false);
  expect(formatRecordedOn({ ...clip, recordedOn: "2026-02-31" })).toBe(
    "Unknown",
  );
  expect(formatRecordedOn({ ...clip, recordedOn: "2024-02-29" })).not.toBe(
    "Unknown",
  );
});
test("remembered source timestamps survive later segment edits without clamping", () => {
  const edited = { ...clip, start: 5, end: 8, bookmark: 2.5 };
  expect(rememberedMoment(edited)).toEqual({ time: 2.5, outsideSegment: true });
  expect(rememberedMoment({ ...clip, bookmark: 6 })).toEqual({
    time: 6,
    outsideSegment: false,
  });
  for (const bookmark of [null, NaN, -1, 99])
    expect(rememberedMoment({ ...clip, bookmark })).toBeNull();
});
test("A/B switching maps elapsed seconds to each source and bounds by shorter segment", () => {
  const other = { ...clip, start: 4, end: 7 };
  expect(sourceTimeAtElapsed(clip, 2, 3)).toBe(3);
  expect(sourceTimeAtElapsed(other, 2, 3)).toBe(6);
  expect(sourceTimeAtElapsed(other, 9, 3)).toBe(7);
  expect(sourceTimeAtElapsed(other, -2, 3)).toBe(4);
  expect(sourceTimeAtElapsed(other, NaN, 3)).toBe(4);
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

test("a removed reference remains distinguishable from never selecting one in export", () => {
  const value = comparisonExport({ ...clip, referenceId: "removed-reference" });
  expect(value).toContain("Reference recording unavailable on this device.");
  expect(value).not.toContain("No reference recording selected.");
  expect(value).toContain("My observation");
  expect(value).not.toContain("removed-reference");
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
