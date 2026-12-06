jest.mock("@react-native-async-storage/async-storage", () => ({
  __esModule: true,
  default: { getItem: jest.fn(), setItem: jest.fn() },
}));
import AsyncStorage from "@react-native-async-storage/async-storage";
import {
  deleteWalkEntry,
  getWalkEntry,
  journalUuid,
  listWalkEntries,
  mergeWalkEntries,
  readJournalSnapshot,
  saveWalkEntry,
  subscribeJournal,
} from "../src/services/journal/repository";
import {
  validWalkDate,
  validCalendarDate,
  type WalkEntryDraft,
} from "../src/services/journal/types";
import { walkEntryExport } from "../src/services/journal/export";
import type { CheckIn } from "../src/services/checkins/types";
let raw: string | null = null;
beforeEach(() => {
  raw = null;
  jest.clearAllMocks();
  (AsyncStorage.getItem as jest.Mock).mockImplementation(async () => raw);
  (AsyncStorage.setItem as jest.Mock).mockImplementation(
    async (_k: string, value: string) => {
      raw = value;
    },
  );
});
function draft(patch: Partial<WalkEntryDraft> = {}): WalkEntryDraft {
  return {
    id: journalUuid(),
    title: "My walk",
    walkDate: "2026-01-10",
    confirmedTaken: true,
    planId: null,
    planUpdatedAt: null,
    routeChanged: false,
    feeling: null,
    note: "A personal note",
    checkInIds: [],
    ...patch,
  };
}
test("validates calendar dates separately from entry-time future checks", () => {
  expect(validWalkDate("2024-02-29", "2026-01-10")).toBe(true);
  expect(validWalkDate("2025-02-29", "2026-01-10")).toBe(false);
  expect(validWalkDate("2026-01-11", "2026-01-10")).toBe(false);
  expect(validCalendarDate("2099-01-01")).toBe(true);
  expect(validCalendarDate("2026-13-02")).toBe(false);
});
test("independent confirmed entries require neither a plan nor recording; duplicate submit does not duplicate", async () => {
  const input = draft();
  const one = await saveWalkEntry(input);
  expect(one.planId).toBeNull();
  await expect(saveWalkEntry(input)).rejects.toThrow("changed elsewhere");
  expect(await listWalkEntries()).toHaveLength(1);
  await expect(
    saveWalkEntry({ ...draft(), confirmedTaken: false } as never),
  ).rejects.toThrow();
});
test("serializes concurrent creates without dropping either entry", async () => {
  await Promise.all([saveWalkEntry(draft()), saveWalkEntry(draft())]);
  expect(await listWalkEntries()).toHaveLength(2);
});
test("optimistic edits preserve the winner and reject a stale editor", async () => {
  const original = await saveWalkEntry(draft());
  const changed = await saveWalkEntry(
    { ...original, note: "Changed locally" },
    original.mutationId,
  );
  await expect(
    saveWalkEntry({ ...original, note: "Stale draft" }, original.mutationId),
  ).rejects.toThrow("changed elsewhere");
  expect((await getWalkEntry(original.id))?.note).toBe("Changed locally");
  expect(changed.revision).toBe(2);
});
test("snapshot merge preserves a local edit made while sync was in flight", async () => {
  const original = await saveWalkEntry(draft());
  const base = await readJournalSnapshot();
  await saveWalkEntry(
    { ...original, note: "New local note" },
    original.mutationId,
  );
  const remote = {
    ...original,
    revision: 2,
    mutationId: journalUuid(),
    note: "Remote note",
  };
  const result = await mergeWalkEntries([remote], base);
  expect(result.conflicts).toEqual([original.id]);
  expect((await getWalkEntry(original.id))?.note).toBe("New local note");
});
test("unchanged snapshot merge applies atomically and subscribers observe successful writes", async () => {
  const original = await saveWalkEntry(draft());
  const base = await readJournalSnapshot();
  const listener = jest.fn(),
    unsubscribe = subscribeJournal(listener);
  const remote = {
    ...original,
    revision: 2,
    mutationId: journalUuid(),
    note: "Reviewed remote note",
  };
  expect((await mergeWalkEntries([remote], base)).merged).toEqual([
    original.id,
  ]);
  expect(listener).toHaveBeenCalledTimes(1);
  unsubscribe();
  expect((await getWalkEntry(original.id))?.note).toBe(remote.note);
});
test("deletion keeps a sanitized tombstone and refuses remote resurrection", async () => {
  const original = await saveWalkEntry(draft({ checkInIds: ["clip-1"] }));
  await deleteWalkEntry(original.id, original.mutationId);
  const base = await readJournalSnapshot();
  expect(await listWalkEntries()).toHaveLength(0);
  expect(base.entries[0]).toMatchObject({
    note: "",
    checkInIds: [],
    planId: null,
    title: "Removed walk entry",
    revision: 2,
  });
  expect(base.entries[0].deletedAt).toBeTruthy();
  expect((await mergeWalkEntries([original], base)).conflicts).toEqual([
    original.id,
  ]);
});
test("failed persistence and corrupt envelopes do not overwrite the previous record", async () => {
  const original = await saveWalkEntry(draft());
  const before = raw;
  (AsyncStorage.setItem as jest.Mock).mockRejectedValueOnce(new Error("Quota"));
  await expect(
    saveWalkEntry({ ...original, note: "Lost write" }, original.mutationId),
  ).rejects.toThrow("Quota");
  expect(raw).toBe(before);
  raw = "invalid";
  await expect(saveWalkEntry(draft())).rejects.toThrow("not been replaced");
  expect(raw).toBe("invalid");
});
test("export includes only explicitly selected linked observations and preserves timestamp meanings", async () => {
  const entry = await saveWalkEntry(
    draft({ checkInIds: ["clip-1", "removed"] }),
  );
  const clip = {
    id: "clip-1",
    title: "Private clip",
    createdAt: "2026-01-12T10:00:00.000Z",
    recordedOn: null,
    note: "Private recording observation",
    bookmark: 1,
    videoUri: "secret-video-uri",
    photoUri: "secret-photo-uri",
  } as CheckIn;
  const noClip = walkEntryExport(entry, [], [clip], false);
  expect(noClip).not.toContain("Private recording observation");
  const withClip = walkEntryExport(entry, ["clip-1", "removed"], [clip], false);
  expect(withClip).toContain("Private recording observation");
  expect(withClip).toContain("Recorded on: Unknown");
  expect(withClip).toContain("Added on:");
  expect(withClip).toContain("Source unavailable");
  expect(withClip).not.toContain("secret-video-uri");
  expect(withClip).not.toContain("secret-photo-uri");
});

test("a stale deletion cannot erase a newer observation", async () => {
  const original = await saveWalkEntry(draft());
  const newer = await saveWalkEntry(
    { ...original, note: "Keep this newer observation" },
    original.mutationId,
  );
  await expect(
    deleteWalkEntry(original.id, original.mutationId),
  ).rejects.toThrow("changed elsewhere");
  expect(await getWalkEntry(original.id)).toEqual(newer);
});

test("a malformed import batch leaves every local record untouched", async () => {
  const original = await saveWalkEntry(draft());
  const before = await readJournalSnapshot();
  const revised = {
    ...original,
    mutationId: journalUuid(),
    note: "Not applied",
  };
  await expect(
    mergeWalkEntries(
      [revised, { ...revised, id: journalUuid(), walkDate: "2026-02-30" }],
      before,
    ),
  ).rejects.toThrow();
  expect(await readJournalSnapshot()).toEqual(before);
});

test("restoring a valid calendar date is independent of this device's current date", async () => {
  const original = await saveWalkEntry(draft());
  const before = await readJournalSnapshot();
  const imported = {
    ...original,
    id: journalUuid(),
    mutationId: journalUuid(),
    walkDate: "2099-01-01",
  };
  expect((await mergeWalkEntries([imported], before)).merged).toEqual([
    imported.id,
  ]);
  expect((await getWalkEntry(imported.id))?.walkDate).toBe("2099-01-01");
  await expect(
    saveWalkEntry({ ...draft(), walkDate: "2099-01-01" }),
  ).rejects.toThrow("on or before today");
});
