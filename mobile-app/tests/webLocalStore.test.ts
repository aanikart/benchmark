import { outingView } from "../src/features/outings/outingView";
import { initialPlanner, plannerReducer } from "../src/features/planner/PlannerContext";
import type { OutingSnapshot } from "../shared/contracts";
import { SNAPSHOT_SCHEMA_VERSION } from "../shared/contracts";
import { candidate, place, prefs, FETCHED } from "./fixtures";
import * as store from "../src/services/localStore.web";

const KEY = "benchmark.saved-outings.v1";
const originalWindow = Object.getOwnPropertyDescriptor(globalThis, "window");
let values: Map<string, string>;
let setItem: jest.Mock;
const snapshot = (savedAt = FETCHED): OutingSnapshot => ({
  schemaVersion: SNAPSHOT_SCHEMA_VERSION, regionId: "synthetic-test", originPlaceId: "node/100",
  destinationPlaceId: "node/101", prefs: prefs(), outward: candidate([150], []),
  returnMode: "undecided", returnRoute: null,
  places: [place({ id: "node/100" }), place({ id: "node/101" })],
  catalogFetchedAt: FETCHED, catalogOrigin: "recorded", attribution: ["synthetic test fixture"], savedAt,
});
const insert = (id: string, date = FETCHED) => store.insertOuting({ id, name: ` Walk ${id} `, note: "Original note", snapshot: snapshot(date) });

beforeEach(() => {
  values = new Map();
  setItem = jest.fn((key: string, value: string) => { values.set(key, value); });
  Object.defineProperty(globalThis, "window", { configurable: true, value: {
    localStorage: { getItem: (key: string) => values.get(key) ?? null, setItem },
  } });
});
afterEach(() => {
  if (originalWindow) Object.defineProperty(globalThis, "window", originalWindow);
  else Reflect.deleteProperty(globalThis, "window");
  jest.useRealTimers();
  jest.restoreAllMocks();
});

test("saved records survive a fresh adapter module and list newest first", async () => {
  await insert("older", "2026-11-16T10:00:00.000Z");
  await insert("newer", "2026-11-17T10:00:00.000Z");
  let reloaded!: typeof store;
  jest.isolateModules(() => { reloaded = require("../src/services/localStore.web"); });
  expect((await reloaded.listOutings()).map(r => r.id)).toEqual(["newer", "older"]);
  expect(await reloaded.getOuting("older")).toMatchObject({ name: "Walk older", note: "Original note", syncState: "local-only", snapshot: snapshot() });
  expect(await reloaded.getOuting("missing")).toBeNull();
});

test("updating text changes list ordering but preserves the original saved route", async () => {
  await insert("first", "2026-11-16T10:00:00.000Z");
  await insert("second", "2026-11-17T10:00:00.000Z");
  jest.useFakeTimers().setSystemTime(new Date("2026-12-05T12:00:00.000Z"));
  await store.updateOutingText("first", " Renamed ", "New note");
  const rows = await store.listOutings();
  expect(rows.map(r => r.id)).toEqual(["first", "second"]);
  expect(rows[0]).toMatchObject({ name: "Renamed", note: "New note", savedAt: FETCHED, updatedAt: "2026-12-05T12:00:00.000Z", snapshot: snapshot() });
});

test.each([
  ["missing note", { note: undefined }],
  ["invalid timestamp", { savedAt: "yesterday" }],
  ["invalid updated timestamp", { updatedAt: "bad date" }],
  ["invalid return mode", { returnMode: "teleport" }],
])("rejects malformed stored row: %s", async (_label, patch) => {
  await insert("one");
  const rows = JSON.parse(values.get(KEY)!);
  Object.assign(rows[0], patch);
  values.set(KEY, JSON.stringify(rows));
  await expect(store.listOutings()).rejects.toThrow("could not be read");
});

test.each(["{broken JSON", '{"not":"an array"}', '[null]'])("rejects malformed browser storage: %s", async raw => {
  values.set(KEY, raw);
  await expect(store.listOutings()).rejects.toThrow();
});

test("unsupported snapshots remain visible as unavailable without losing their names", async () => {
  await insert("old-version");
  const rows = JSON.parse(values.get(KEY)!);
  rows[0].snapshot.schemaVersion = 999;
  values.set(KEY, JSON.stringify(rows));
  expect(await store.getOuting("old-version")).toMatchObject({ id: "old-version", name: "Walk old-version", snapshot: null });
});

test("duplicate creation fails without overwriting the existing walk", async () => {
  await insert("one");
  const before = values.get(KEY);
  await expect(store.insertOuting({ id: "one", name: "Replacement", note: "Changed", snapshot: snapshot() })).rejects.toThrow("already saved");
  expect(values.get(KEY)).toBe(before);
});

test("quota failure on creation preserves earlier saved data and supports retry", async () => {
  await insert("first");
  const before = values.get(KEY);
  setItem.mockImplementationOnce(() => { throw new Error("QuotaExceededError"); });
  await expect(insert("second")).rejects.toThrow("could not save");
  expect(values.get(KEY)).toBe(before);
  await insert("second");
  expect(await store.getOuting("second")).not.toBeNull();
});

test("quota failure on editing preserves original text", async () => {
  await insert("one");
  setItem.mockImplementationOnce(() => { throw new Error("QuotaExceededError"); });
  await expect(store.updateOutingText("one", "Edited", "New note")).rejects.toThrow("could not save");
  expect(await store.getOuting("one")).toMatchObject({ name: "Walk one", note: "Original note" });
});

test("deletion removes only the chosen walk and editing a removed walk fails", async () => {
  await insert("one"); await insert("two");
  await store.deleteOuting("one");
  expect((await store.listOutings()).map(r => r.id)).toEqual(["two"]);
  await expect(store.updateOutingText("one", "New name", "")).rejects.toThrow("no longer saved");
});

test("round trips retain seat requirements and an unknown armrest never splits either saved direction", async () => {
  const unknown = place({ id: "node/11", backrest: "yes", armrest: "unknown" });
  const equipped = place({ id: "node/12", backrest: "yes", armrest: "yes" });
  const s = snapshot();
  const trip: OutingSnapshot = { ...s, prefs: { ...s.prefs, requireArmrests: true, requireBackrest: true },
    outward: candidate([60, 120, 75], [unknown.id, equipped.id]),
    returnMode: "walk", returnRoute: candidate([80, 125, 65], [equipped.id, unknown.id], "return"),
    places: [...s.places, unknown, equipped] };
  await store.insertOuting({ id: "round-trip", name: "Equipment required", note: "", snapshot: trip });
  const loaded = (await store.getOuting("round-trip"))!.snapshot!;
  expect(loaded.prefs.requireArmrests).toBe(true);
  const metrics = outingView(loaded);
  expect(metrics.outward.analysis.stretchesMetres).toEqual([180, 75]);
  expect(metrics.back!.analysis.stretchesMetres).toEqual([80, 190]);
  expect(metrics.completeStretches).toEqual([180, 155, 190]);
  const restored = plannerReducer(initialPlanner, { type: "restorePlan", snapshot: loaded });
  expect(plannerReducer(restored, { type: "submit", requestId: "repeat" }).submitted?.prefs).toEqual(trip.prefs);

  const rows = JSON.parse(values.get(KEY)!);
  delete rows[0].snapshot.prefs.requireArmrests;
  values.set(KEY, JSON.stringify(rows));
  const legacy = (await store.getOuting("round-trip"))!.snapshot!;
  expect(outingView(legacy).outward.analysis.stretchesMetres).toEqual([60, 120, 75]);
  expect(plannerReducer(restored, { type: "restorePlan", snapshot: legacy }).requireArmrests).toBe(false);
});
