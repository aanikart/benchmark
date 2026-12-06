jest.mock("@react-native-async-storage/async-storage", () => ({
  __esModule: true, default: { getItem: jest.fn(), setItem: jest.fn() },
}));
import AsyncStorage from "@react-native-async-storage/async-storage";
import { initialPlanner, plannerReducer } from "../src/features/planner/PlannerContext";
import { loadPreferences, localPreferences, preferencesToRemember, savePreferences } from "../src/features/planner/preferenceStorage";

let raw: string | null;
beforeEach(() => {
  raw = null;
  jest.clearAllMocks();
  (AsyncStorage.getItem as jest.Mock).mockImplementation(async () => raw);
  (AsyncStorage.setItem as jest.Mock).mockImplementation(async (_key, text) => { raw = text; });
});

test("persists active support and pace preferences in order, and loads the last edit on a fresh start", async () => {
  const old = localPreferences(initialPlanner);
  const edit = { type: "applyPreferences", ft: 396, timePreference: { minutes: 2, feetPerMinute: 198 },
    requireBackrest: true, requireArmrests: true, allowPicnicTables: true } as const;
  const next = plannerReducer(initialPlanner, edit);
  const latest = preferencesToRemember(edit, next, old)!;
  const first = savePreferences(old), second = savePreferences(latest);
  expect(await loadPreferences()).toEqual(latest);
  await Promise.all([first, second]);
  expect(JSON.parse(raw!)).toEqual(latest);
  expect(raw).not.toMatch(/originId|destinationId|submitted|coordinates/);
});

test("restoring an old plan cannot relax a personal seat requirement after restart", async () => {
  const personal = localPreferences({ ...initialPlanner, requireArmrests: true });
  await savePreferences(personal);
  const older = { ...initialPlanner, requireArmrests: false, limitFt: 450 };
  expect(preferencesToRemember({ type: "submit", requestId: "repeat" }, older, personal)).toBeNull();
  const distanceOnly = preferencesToRemember({ type: "setLimit", ft: 450 }, older, personal)!;
  await savePreferences(distanceOnly);
  expect(await loadPreferences()).toMatchObject({ limitFt: 450, requireArmrests: true });
});

test("missing flags default to false, while malformed, unreasonable and inconsistent preferences are rejected", async () => {
  expect(await loadPreferences()).toBeNull();
  const old = { limitFt: 300, requireBackrest: true, allowPicnicTables: false };
  raw = JSON.stringify(old);
  expect(await loadPreferences()).toMatchObject({ ...old, requireArmrests: false });
  for (const invalid of [null, { ...old, limitFt: 45 }, { ...old, requireArmrests: "yes" },
    { ...old, timePreference: { minutes: 3, feetPerMinute: 200 } }]) {
    raw = JSON.stringify(invalid);
    await expect(loadPreferences()).rejects.toThrow();
  }
});

test("a failed write does not block a later successful edit", async () => {
  (AsyncStorage.setItem as jest.Mock).mockRejectedValueOnce(new Error("Quota exceeded"));
  const value = localPreferences(initialPlanner);
  await expect(savePreferences(value)).rejects.toThrow("Quota exceeded");
  await savePreferences({ ...value, requireArmrests: true });
  expect((await loadPreferences())!.requireArmrests).toBe(true);
});
