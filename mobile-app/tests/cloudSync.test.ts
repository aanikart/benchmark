import {
  emptyCloudState,
  emptyAccount,
  queueEntry,
  drainOutbox,
  metadataOf,
  entrySyncLabel,
  type RemoteEntry,
  type CloudState,
} from "../src/services/cloud/model";
import type { WalkEntry } from "../src/services/journal/types";
const owner = "aaaaaaaa-aaaa-4aaa-8aaa-aaaaaaaaaaaa",
  other = "bbbbbbbb-bbbb-4bbb-8bbb-bbbbbbbbbbbb";
const id = "11111111-1111-4111-8111-111111111111";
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
  title: "Test walk",
  planId: "private-plan",
  planUpdatedAt: null,
  routeChanged: false,
  feeling: "comfortable",
  note: "Personal note",
  checkInIds: ["private-video-id"],
  ...over,
});
const remote = (over: Partial<RemoteEntry> = {}): RemoteEntry => ({
  id,
  owner_id: owner,
  version: 2,
  payload: metadataOf(entry()),
  deleted_at: null,
  updated_at: "2026-01-01T12:00:00.000Z",
  ...over,
});
const clone = <T>(x: T): T => JSON.parse(JSON.stringify(x));
test("metadata whitelist never includes local source IDs, media, or keys", () => {
  const payload = metadataOf({
    ...entry(),
    videoUri: "file:///private/video",
    keypoints: [1, 2, 3],
  } as WalkEntry);
  expect(Object.keys(payload).sort()).toEqual([
    "createdAt",
    "feeling",
    "hasLocalSources",
    "note",
    "routeChanged",
    "schemaVersion",
    "title",
    "walkDate",
  ]);
  expect(JSON.stringify(payload)).not.toMatch(
    /private-plan|private-video-id|file:|keypoints/,
  );
  expect(payload.hasLocalSources).toBe(true);
});
test("queueing is explicit, immutable and durable-serializable without touching the original state", () => {
  const original = emptyCloudState();
  const queued = queueEntry(original, owner, entry());
  expect(original.accounts).toEqual({});
  expect(queued.accounts[owner].pending[id]).toMatchObject({
    expectedVersion: 0,
    mutationId: entry().mutationId,
  });
  expect(entrySyncLabel(clone(queued), owner, entry())).toBe("Pending sync");
});
test("pending writes survive offline errors for idempotent retry", async () => {
  let state = queueEntry(emptyCloudState(), owner, entry());
  let durable = clone(state);
  const push = jest
    .fn()
    .mockRejectedValueOnce(new Error("Offline"))
    .mockResolvedValue({ status: "applied", version: 1 });
  state = await drainOutbox(
    state,
    owner,
    { push, pull: async () => [] },
    async (s) => {
      durable = clone(s);
    },
  );
  expect(durable.accounts[owner].pending[id]).toBeDefined();
  expect(state.accounts[owner].lastError).toBe("Offline");
  state = await drainOutbox(
    durable,
    owner,
    { push, pull: async () => [] },
    async (s) => {
      durable = clone(s);
    },
  );
  expect(push.mock.calls[0][0].mutationId).toBe(
    push.mock.calls[1][0].mutationId,
  );
  expect(state.accounts[owner].pending[id]).toBeUndefined();
  expect(entrySyncLabel(state, owner, entry())).toBe("Synced");
});
test("lost acknowledgement retries exact mutation without changing expected revision", async () => {
  const initial = queueEntry(emptyCloudState(), owner, entry());
  const push = jest.fn().mockResolvedValue({ status: "applied", version: 1 });
  await expect(
    drainOutbox(initial, owner, { push, pull: async () => [] }, async () => {
      throw new Error("disk full");
    }),
  ).rejects.toThrow("disk full");
  const result = await drainOutbox(
    initial,
    owner,
    { push, pull: async () => [] },
    async () => {},
  );
  expect(push.mock.calls[0][0]).toEqual(push.mock.calls[1][0]);
  expect(result.accounts[owner].bindings[id].version).toBe(1);
});
test("another account cannot queue a bound local entry or send the first account queue", async () => {
  const state = queueEntry(emptyCloudState(), owner, entry());
  expect(() => queueEntry(state, other, entry())).toThrow(
    "another cloud account",
  );
  const push = jest.fn();
  const next = await drainOutbox(
    state,
    other,
    { push, pull: async () => [] },
    async () => {},
  );
  expect(push).not.toHaveBeenCalled();
  expect(next.accounts[owner].pending[id]).toEqual(
    state.accounts[owner].pending[id],
  );
});
test("version conflict preserves local queue and blocks automatic retry", async () => {
  const state = queueEntry(emptyCloudState(), owner, entry());
  const push = jest
    .fn()
    .mockResolvedValue({ status: "conflict", current: remote() });
  const next = await drainOutbox(
    state,
    owner,
    { push, pull: async () => [] },
    async () => {},
  );
  expect(next.accounts[owner].conflicts[id]).toEqual(remote());
  expect(next.accounts[owner].pending[id].payload?.note).toBe("Personal note");
  await drainOutbox(
    next,
    owner,
    { push, pull: async () => [] },
    async () => {},
  );
  expect(push).toHaveBeenCalledTimes(1);
  expect(() => queueEntry(next, owner, entry())).toThrow("Resolve");
});
test("local edits made after a queued version are not labeled synced by its acknowledgement", async () => {
  const newer = entry({
    revision: 2,
    mutationId: "10000000-0000-4000-8000-000000000002",
    note: "New local note",
  });
  const initial = queueEntry(emptyCloudState(), owner, entry());
  expect(() => queueEntry(initial, owner, newer)).toThrow("previous change");
  const next = await drainOutbox(
    initial,
    owner,
    {
      push: async () => ({ status: "applied", version: 1 }),
      pull: async () => [],
    },
    async () => {},
  );
  expect(entrySyncLabel(next, owner, newer)).toBe("Local changes — not queued");
  const queued = queueEntry(next, owner, newer);
  expect(queued.accounts[owner].pending[id]).toMatchObject({
    expectedVersion: 1,
    payload: { note: "New local note" },
  });
});
test("deleted entries queue only sanitized tombstones; acknowledged deletion prevents resurrection", async () => {
  const dead = entry({ deletedAt: "2026-01-02T12:00:00.000Z" });
  const state = queueEntry(emptyCloudState(), owner, dead);
  expect(state.accounts[owner].pending[id].payload).toBeNull();
  const next = await drainOutbox(
    state,
    owner,
    {
      push: async () => ({ status: "applied", version: 1 }),
      pull: async () => [],
    },
    async () => {},
  );
  expect(() => queueEntry(next, owner, entry())).toThrow("deleted");
});
test("queueing an unchanged acknowledged record is a no-op", () => {
  const state: CloudState = emptyCloudState();
  state.accounts[owner] = {
    ...emptyAccount(),
    bindings: {
      [id]: {
        version: 3,
        acknowledgedMutationId: entry().mutationId,
        deleted: false,
      },
    },
  };
  expect(queueEntry(state, owner, entry()).accounts[owner].pending).toEqual({});
});

test("remote payload validation rejects impossible dates and malformed record timestamps", () => {
  const {
    metadataSchema,
    remoteSchema,
  } = require("../src/services/cloud/model");
  const payload = {
    schemaVersion: 1,
    title: "Walk",
    walkDate: "2026-02-30",
    createdAt: "2026-01-01T00:00:00.000Z",
    routeChanged: false,
    feeling: null,
    note: "",
    hasLocalSources: false,
  };
  expect(metadataSchema.safeParse(payload).success).toBe(false);
  payload.walkDate = "2026-02-28";
  expect(metadataSchema.safeParse(payload).success).toBe(true);
  const row = {
    id: "11111111-1111-4111-8111-111111111111",
    owner_id: "aaaaaaaa-aaaa-4aaa-8aaa-aaaaaaaaaaaa",
    version: 1,
    payload,
    updated_at: "not-a-date",
    deleted_at: null,
  };
  expect(remoteSchema.safeParse(row).success).toBe(false);
  expect(
    remoteSchema.safeParse({ ...row, updated_at: "2026-02-28T12:00:00+00:00" })
      .success,
  ).toBe(true);
  expect(
    remoteSchema.safeParse({
      ...row,
      updated_at: "2026-02-28T12:00:00+00:00",
      deleted_at: "tomorrow",
      payload: null,
    }).success,
  ).toBe(false);
});
