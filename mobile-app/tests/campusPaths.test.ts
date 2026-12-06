import { campusRouter, type CampusExtract } from "../src/services/campusPaths";
import { fetchComparison, fetchReturn, bundledCatalog } from "../src/services/outingApi";
import { comparisonSchema } from "../shared/contracts";
import { distanceM } from "../shared/geo";

const points = [[-122.1700, 37.427], [-122.1680, 37.427], [-122.1660, 37.427],
  [-122.1698, 37.4272], [-122.1690, 37.4272]] as const;
const extract: CampusExtract = { recordedAt: "2026-12-06T12:00:00Z", points,
  ways: [["Campus Walk", [0, 1, 2]], ["Courtyard", [3, 4]]] };
const route = campusRouter(extract);
const prefs = { requireBackrest: false, allowPicnicTables: false, excludedPlaceIds: [], maxStretchM: 150 };

test("connects nearby compatible paths without crossing gaps in the map", async () => {
  const result = await route([points[3], points[2]]);
  expect(result.snapOffsetsM[0]).toBeGreaterThan(15);
  expect(result.snapOffsetsM[0]).toBeLessThan(60);
  expect(result.steps[0].instruction).toContain("Campus Walk");
  expect(result.coordinates).not.toContainEqual(points[3]);
  expect(result.fetchedAt).toBe(extract.recordedAt);
});

test("same-segment stops split the walked path without doubling back to either end", async () => {
  const start = [-122.1698, 37.427] as const, rest = [-122.1694, 37.427] as const, end = [-122.1689, 37.427] as const;
  const result = await route([start, rest, end]);
  expect(result.waypointIndices).toEqual([0, 1, 2]);
  expect(result.totalMetres).toBeCloseTo(distanceM(start, end), 2);
  expect(result.steps.map(s => s.legIndex)).toEqual([0, 1]);
});

test("a stop on an isolated path cannot use the larger endpoint tolerance", async () => {
  await expect(route([points[0], points[3], points[2]])).rejects.toMatchObject({ code: "NO_ROUTE" });
  await expect(route([points[0], [-122.17, 37.44], points[2]])).rejects.toMatchObject({ code: "NO_ROUTABLE_POINT", waypoints: [1] });
});

test("the downloaded Stanford snapshot supports a complete bench comparison and a separately routed return", async () => {
  const input = {
    requestId: "download-test", origin: { placeId: "node/3355037887" }, destination: { placeId: "node/5648594207" }, prefs,
  };
  const options = { catalog: bundledCatalog(), preferDownloaded: true };
  const result = await fetchComparison(input, undefined, options);
  expect(comparisonSchema.safeParse(result).success).toBe(true);
  expect(result.direct.route.source).toBe("campus_paths");
  expect(result.alternative?.stopPlaceIds.length).toBeGreaterThan(0);
  const back = await fetchReturn({ ...input, stopPlaceIds: result.alternative!.stopPlaceIds }, undefined, options);
  expect(back.direction).toBe("return");
  expect(back.route.requested[0]).toEqual(result.direct.route.requested[1]);
});

test("a cancellation and an online geometry rejection never become a successful fallback", async () => {
  const controller = new AbortController(); controller.abort();
  const input = { requestId: "no-retry", origin: { placeId: "node/3355037887" }, destination: { placeId: "node/5648594207" }, prefs };
  await expect(fetchComparison(input, controller.signal, { preferDownloaded: true })).rejects.toMatchObject({ name: "AbortError" });
  const old = process.env.EXPO_PUBLIC_OUTING_API_URL;
  process.env.EXPO_PUBLIC_OUTING_API_URL = "https://test.invalid/outing-api";
  const mock = jest.spyOn(global, "fetch").mockResolvedValue({
    ok: false, json: async () => ({ ok: false, error: { code: "NO_ROUTABLE_POINT", message: "No connected path." } }),
  } as Response);
  try { await expect(fetchComparison(input)).rejects.toMatchObject({ code: "NO_ROUTABLE_POINT" }); }
  finally { mock.mockRestore(); if (old) process.env.EXPO_PUBLIC_OUTING_API_URL = old; else delete process.env.EXPO_PUBLIC_OUTING_API_URL; }
});

test("Hoover's isolated courtyard does not hide a connected campus walk to The Claw", async () => {
  const result = await fetchComparison({
    requestId: "hoover-claw", origin: { placeId: "node/14001952807" },
    destination: { placeId: "node/6558649951" }, prefs,
  }, undefined, { preferDownloaded: true });
  expect(result.direct.route.snapOffsetsM[0]).toBeGreaterThan(17);
  expect(result.direct.route.snapOffsetsM[0]).toBeLessThanOrEqual(60);
  expect(result.direct.route.totalMetres).toBeGreaterThan(0);
});
