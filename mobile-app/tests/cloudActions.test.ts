import {
  enqueue,
  restoreRemote,
  syncNow,
  keepLocal,
  removeCloudCopy,
} from "../src/services/cloud/actions";
import {
  emptyCloudState,
  emptyAccount,
  metadataOf,
  queueEntry,
  remoteSchema,
} from "../src/services/cloud/model";
import type { CloudState, RemoteEntry } from "../src/services/cloud/model";
import { walkEntrySchema } from "../src/services/journal/types";
import type { WalkEntry, JournalSnapshot } from "../src/services/journal/types";
const owner = "aaaaaaaa-aaaa-4aaa-8aaa-aaaaaaaaaaaa",
  id = "11111111-1111-4111-8111-111111111111";
let mockState: CloudState;
let mockJournal: JournalSnapshot;
let mockConflicts: string[] = [];
let mockFailPersistAt = 0,
  mockPersistCalls = 0;
const mockPush = jest.fn();
const mockMerge = jest.fn();
jest.mock("../src/services/cloud/storage", () => ({
  readCloudState: async () => JSON.parse(JSON.stringify(mockState)),
  persistCloudState: async (s: CloudState) => {
    mockPersistCalls++;
    if (mockFailPersistAt === mockPersistCalls)
      throw new Error("Simulated storage failure");
    mockState = JSON.parse(JSON.stringify(s));
  },
  withCloudLock: async (fn: () => Promise<unknown>) => fn(),
}));
jest.mock("../src/services/cloud/client", () => ({
  transportFor: () => ({ push: mockPush, pull: async () => [] }),
}));
jest.mock("../src/services/journal/repository", () => ({
  readJournalSnapshot: async () => mockJournal,
  journalUuid: () => "99999999-9999-4999-8999-999999999999",
  mergeWalkEntries: async (entries: WalkEntry[], expected: JournalSnapshot) => {
    mockMerge(entries, expected);
    if (!mockConflicts.length) mockJournal = { schemaVersion: 1, entries };
    return {
      merged: mockConflicts.length ? [] : entries.map((e) => e.id),
      conflicts: mockConflicts,
    };
  },
}));
const entry = (over: Partial<WalkEntry> = {}): WalkEntry => ({
  schemaVersion: 1,
  id,
  revision: 1,
  mutationId: "10000000-0000-4000-8000-000000000001",
  createdAt: "2026-01-01T12:00:00.000Z",
  updatedAt: "2026-01-01T12:00:00.000Z",
  deletedAt: null,
  walkDate: "2026-01-01",
  confirmedTaken: true,
  title: "Original local",
  planId: "local-plan",
  planUpdatedAt: null,
  routeChanged: false,
  feeling: null,
  note: "Local note",
  checkInIds: ["local-clip"],
  ...over,
});
const remote = (over: Partial<RemoteEntry> = {}): RemoteEntry => ({
  id,
  owner_id: owner,
  version: 3,
  deleted_at: null,
  updated_at: "2026-01-02T12:00:00.000Z",
  payload: { ...metadataOf(entry()), title: "Cloud title", note: "Cloud note" },
  ...over,
});
beforeEach(() => {
  mockState = emptyCloudState();
  mockJournal = { schemaVersion: 1, entries: [] };
  mockConflicts = [];
  mockFailPersistAt = 0;
  mockPersistCalls = 0;
  mockPush.mockReset().mockResolvedValue({ status: "applied", version: 1 });
  mockMerge.mockReset();
});
test("restore onto another device creates metadata without inventing source links", async () => {
  await restoreRemote(owner, remote(), mockJournal);
  expect(mockJournal.entries[0]).toMatchObject({
    id,
    title: "Cloud title",
    note: "Cloud note",
    planId: null,
    checkInIds: [],
  });
  expect(mockState.accounts[owner].bindings[id]).toMatchObject({
    version: 3,
    acknowledgedMutationId: mockJournal.entries[0].mutationId,
  });
  expect(mockPush).not.toHaveBeenCalled();
});
test("explicit restore on original device preserves local clip/plan links", async () => {
  mockJournal = { schemaVersion: 1, entries: [entry()] };
  mockState.ownership[id] = owner;
  await restoreRemote(owner, remote(), mockJournal);
  expect(mockJournal.entries[0]).toMatchObject({
    note: "Cloud note",
    planId: "local-plan",
    checkInIds: ["local-clip"],
    revision: 2,
  });
});
test("concurrent local edit makes restore fail without an acknowledgement", async () => {
  const expected = { schemaVersion: 1 as const, entries: [entry()] };
  mockJournal = {
    schemaVersion: 1,
    entries: [
      entry({
        note: "Newer local edit",
        mutationId: "20000000-0000-4000-8000-000000000001",
      }),
    ],
  };
  mockState.ownership[id] = owner;
  mockConflicts = [id];
  await expect(restoreRemote(owner, remote(), expected)).rejects.toThrow(
    "local edit",
  );
  expect(mockJournal.entries[0].note).toBe("Newer local edit");
  expect(mockMerge.mock.calls[0][1]).toEqual(expected);
  expect(mockState.accounts[owner]).toBeUndefined();
});
test("restore cannot resurrect a locally deleted entry or overwrite an unrelated local ID", async () => {
  mockJournal = { schemaVersion: 1, entries: [entry()] };
  await expect(restoreRemote(owner, remote(), mockJournal)).rejects.toThrow(
    "separate local entry",
  );
  mockState.ownership[id] = owner;
  mockJournal.entries[0].deletedAt = "2026-01-02T12:00:00.000Z";
  await expect(restoreRemote(owner, remote(), mockJournal)).rejects.toThrow(
    "deleted locally",
  );
  expect(mockMerge).not.toHaveBeenCalled();
});
test("cross-account restore and resolution are rejected before local writes", async () => {
  const r = remote({ owner_id: "bbbbbbbb-bbbb-4bbb-8bbb-bbbbbbbbbbbb" });
  await expect(restoreRemote(owner, r, mockJournal)).rejects.toThrow(
    "account mismatch",
  );
  await expect(keepLocal(owner, entry(), r)).rejects.toThrow(
    "account or entry mismatch",
  );
  expect(mockMerge).not.toHaveBeenCalled();
});
test("deletion after queueing replaces old notes with a tombstone before network upload", async () => {
  mockState = queueEntry(emptyCloudState(), owner, entry());
  mockJournal = {
    schemaVersion: 1,
    entries: [
      entry({
        note: "",
        deletedAt: "2026-01-02T12:00:00.000Z",
        mutationId: "20000000-0000-4000-8000-000000000001",
      }),
    ],
  };
  await syncNow(owner);
  expect(mockPush).toHaveBeenCalledWith(
    expect.objectContaining({
      payload: null,
      deleted: true,
      mutationId: mockJournal.entries[0].mutationId,
    }),
  );
  expect(JSON.stringify(mockPush.mock.calls)).not.toContain("Local note");
});
test("queue refuses a stale local preview", async () => {
  mockJournal = {
    schemaVersion: 1,
    entries: [entry({ mutationId: "20000000-0000-4000-8000-000000000001" })],
  };
  await expect(enqueue(owner, entry())).rejects.toThrow("changed");
  expect(mockState.accounts).toEqual({});
});
test("explicit cleanup replaces an older pending note before the selected sync", async () => {
  mockState = queueEntry(emptyCloudState(), owner, entry());
  const deleted = entry({
    deletedAt: "2026-01-02T12:00:00.000Z",
    note: "",
    planId: null,
    checkInIds: [],
    mutationId: "20000000-0000-4000-8000-000000000001",
  });
  mockJournal = { schemaVersion: 1, entries: [deleted] };
  await enqueue(owner, deleted);
  await syncNow(owner, [id]);
  expect(mockPush).toHaveBeenCalledTimes(1);
  expect(mockPush).toHaveBeenCalledWith(
    expect.objectContaining({
      payload: null,
      deleted: true,
      mutationId: deleted.mutationId,
    }),
  );
  expect(JSON.stringify(mockPush.mock.calls)).not.toContain("Local note");
});
test("applying a cloud tombstone sanitizes local metadata and clears queued content", async () => {
  mockState = queueEntry(emptyCloudState(), owner, entry());
  mockJournal = { schemaVersion: 1, entries: [entry()] };
  await restoreRemote(
    owner,
    remote({ payload: null, deleted_at: "2026-01-02T12:00:00.000Z" }),
    mockJournal,
  );
  expect(mockJournal.entries[0]).toMatchObject({
    deletedAt: "2026-01-02T12:00:00.000Z",
    note: "",
    planId: null,
    checkInIds: [],
    title: "Removed walk entry",
  });
  expect(mockState.accounts[owner].pending[id]).toBeUndefined();
});

test("restoring a Postgres deletion timestamp satisfies the local journal schema", async () => {
  mockState = queueEntry(emptyCloudState(), owner, entry());
  mockJournal = { schemaVersion: 1, entries: [entry()] };
  const deletion = remoteSchema.parse(
    remote({
      payload: null,
      deleted_at: "2026-01-02T12:00:00.123456+00:00",
      updated_at: "2026-01-02T12:00:00.123456+00:00",
    }),
  );
  mockMerge.mockImplementationOnce((entries: WalkEntry[]) => {
    for (const incoming of entries) walkEntrySchema.parse(incoming);
  });

  await restoreRemote(owner, deletion, mockJournal);

  expect(mockJournal.entries[0]).toMatchObject({
    deletedAt: "2026-01-02T12:00:00.123Z",
    title: "Removed walk entry",
    note: "",
    planId: null,
    checkInIds: [],
  });
  expect(mockState.accounts[owner].bindings[id]).toMatchObject({
    version: deletion.version,
    deleted: true,
  });
  expect(mockState.accounts[owner].pending[id]).toBeUndefined();
});

test("removing only the cloud copy queues a sanitized versioned deletion and preserves the local journal", async () => {
  mockJournal = { schemaVersion: 1, entries: [entry()] };
  const before = JSON.stringify(mockJournal);
  await removeCloudCopy(owner, remote());
  expect(mockState.accounts[owner].pending[id]).toMatchObject({
    payload: null,
    deleted: true,
    expectedVersion: 3,
  });
  expect(JSON.stringify(mockJournal)).toBe(before);
  expect(mockMerge).not.toHaveBeenCalled();
  await expect(
    removeCloudCopy("bbbbbbbb-bbbb-4bbb-8bbb-bbbbbbbbbbbb", remote()),
  ).rejects.toThrow("account mismatch");
});
test("deleting an already backed-up local entry queues cleanup without uploading unrelated pending notes", async () => {
  mockState = queueEntry(
    emptyCloudState(),
    owner,
    entry({ id: "22222222-2222-4222-8222-222222222222" }),
  );
  mockState.ownership[id] = owner;
  mockState.accounts[owner].bindings[id] = {
    version: 3,
    acknowledgedMutationId: entry().mutationId,
    deleted: false,
  };
  const deleted = entry({
    deletedAt: "2026-01-02T12:00:00.000Z",
    note: "",
    checkInIds: [],
    planId: null,
    mutationId: "20000000-0000-4000-8000-000000000001",
  });
  mockJournal = { schemaVersion: 1, entries: [deleted] };
  await enqueue(owner, deleted);
  await syncNow(owner, [id]);
  expect(mockPush).toHaveBeenCalledTimes(1);
  expect(mockPush).toHaveBeenCalledWith(
    expect.objectContaining({
      id,
      deleted: true,
      payload: null,
      expectedVersion: 3,
    }),
  );
  expect(
    mockState.accounts[owner].pending["22222222-2222-4222-8222-222222222222"],
  ).toBeDefined();
});

test("restored note cannot later be overwritten by a stale pending upload if final acknowledgement storage fails", async () => {
  mockState = queueEntry(emptyCloudState(), owner, entry());
  mockJournal = { schemaVersion: 1, entries: [entry()] };
  mockFailPersistAt = 2;
  await expect(restoreRemote(owner, remote(), mockJournal)).rejects.toThrow(
    "storage failure",
  );
  expect(mockJournal.entries[0].note).toBe("Cloud note");
  expect(mockState.accounts[owner].pending[id]).toBeUndefined();
  mockFailPersistAt = 0;
  await syncNow(owner);
  expect(mockPush).not.toHaveBeenCalled();
});
test("failed pre-restore queue cancellation keeps local content and old pending selection intact", async () => {
  mockState = queueEntry(emptyCloudState(), owner, entry());
  mockJournal = { schemaVersion: 1, entries: [entry()] };
  mockFailPersistAt = 1;
  await expect(restoreRemote(owner, remote(), mockJournal)).rejects.toThrow(
    "storage failure",
  );
  expect(mockJournal.entries[0].note).toBe("Local note");
  expect(mockState.accounts[owner].pending[id]).toBeDefined();
  expect(mockMerge).not.toHaveBeenCalled();
});
