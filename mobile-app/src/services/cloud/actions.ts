import {
  readJournalSnapshot,
  mergeWalkEntries,
  journalUuid,
} from "../journal/repository";
import type { JournalSnapshot, WalkEntry } from "../journal/types";
import {
  emptyAccount,
  queueEntry,
  drainOutbox,
  type RemoteEntry,
} from "./model";
import { readCloudState, persistCloudState, withCloudLock } from "./storage";
import { transportFor } from "./client";
export async function enqueue(owner: string, entry: WalkEntry) {
  return withCloudLock(async () => {
    const snapshot = await readJournalSnapshot();
    const current = snapshot.entries.find((e) => e.id === entry.id);
    if (current?.mutationId !== entry.mutationId)
      throw new Error("This local entry changed. Refresh before queueing it.");
    await persistCloudState(queueEntry(await readCloudState(), owner, entry));
  });
}
export async function syncNow(owner: string, selectedIds?: readonly string[]) {
  return withCloudLock(async () => {
    const state = await readCloudState();
    const journal = await readJournalSnapshot();
    const a = state.accounts[owner];
    // A locally deleted entry must never upload a previously queued copy of its notes.
    // A lost earlier acknowledgement can cause a CAS conflict, which is shown for review.
    if (a)
      for (const p of Object.values(a.pending)) {
        const current = journal.entries.find((e) => e.id === p.id);
        if (current?.deletedAt && !p.deleted) {
          a.pending[p.id] = {
            id: p.id,
            mutationId: current.mutationId,
            localMutationId: current.mutationId,
            expectedVersion: a.bindings[p.id]?.version ?? 0,
            payload: null,
            deleted: true,
          };
          delete a.conflicts[p.id];
        }
      }
    await persistCloudState(state);
    await drainOutbox(
      state,
      owner,
      transportFor(owner),
      persistCloudState,
      selectedIds,
    );
  });
}
export async function discardPending(owner: string, id: string) {
  return withCloudLock(async () => {
    const s = await readCloudState();
    const a = s.accounts[owner];
    if (a) {
      delete a.pending[id];
      delete a.conflicts[id];
      await persistCloudState(s);
    }
  });
}
/** Explicit resolution retains the latest local content and retries against the shown cloud version. */
export async function keepLocal(
  owner: string,
  entry: WalkEntry,
  remote: RemoteEntry,
) {
  if (remote.owner_id !== owner || remote.id !== entry.id)
    throw new Error("Cloud account or entry mismatch.");
  if (remote.deleted_at)
    throw new Error(
      "Cloud deletion is permanent. Keep this entry local or create a separate new entry.",
    );
  return withCloudLock(async () => {
    const snap = await readJournalSnapshot();
    if (
      snap.entries.find((e) => e.id === entry.id)?.mutationId !==
      entry.mutationId
    )
      throw new Error("Local entry changed. Refresh before resolving.");
    let s = await readCloudState();
    const a = (s.accounts[owner] ??= emptyAccount());
    a.bindings[entry.id] = {
      version: remote.version,
      acknowledgedMutationId: null,
      deleted: false,
    };
    delete a.pending[entry.id];
    delete a.conflicts[entry.id];
    s = queueEntry(s, owner, { ...entry, mutationId: journalUuid() });
    s.accounts[owner].pending[entry.id].localMutationId = entry.mutationId;
    await persistCloudState(s);
  });
}
/** User-selected restore with optimistic local CAS. No clip/plan paths cross devices. */
export async function restoreRemote(
  owner: string,
  remote: RemoteEntry,
  expected: JournalSnapshot,
) {
  if (remote.owner_id !== owner) throw new Error("Cloud account mismatch.");
  return withCloudLock(async () => {
    const s = await readCloudState();
    if (s.ownership[remote.id] && s.ownership[remote.id] !== owner)
      throw new Error(
        "This ID is bound to a different account. No local entry was changed.",
      );
    const existing = expected.entries.find((e) => e.id === remote.id);
    if (existing && !s.ownership[remote.id])
      throw new Error(
        "A separate local entry uses this ID. No overwrite was performed.",
      );
    if (existing?.deletedAt && !remote.deleted_at)
      throw new Error(
        "This entry was deleted locally. Queue its deletion to the cloud; a restore cannot revive it.",
      );
    const before = s.accounts[owner];
    if (before?.pending[remote.id]) {
      delete before.pending[remote.id];
      await persistCloudState(s);
    }
    // Cancel the selected old upload before the separate journal write. If the later
    // acknowledgement fails, that stale queued note can never overwrite this restore.
    const p = remote.payload;
    const now = new Date().toISOString();
    let merged: WalkEntry | undefined;
    if (p || existing) {
      merged = {
        schemaVersion: 1,
        id: remote.id,
        revision: (existing?.revision ?? 0) + 1,
        mutationId: journalUuid(),
        createdAt: p?.createdAt ?? existing!.createdAt,
        updatedAt: now,
        deletedAt: remote.deleted_at
          ? new Date(remote.deleted_at).toISOString()
          : null,
        walkDate: p?.walkDate ?? existing!.walkDate,
        confirmedTaken: true,
        title: p?.title ?? "Removed walk entry",
        note: p?.note ?? "",
        routeChanged: p?.routeChanged ?? false,
        feeling: p?.feeling ?? null,
        planId: remote.deleted_at ? null : (existing?.planId ?? null),
        planUpdatedAt: remote.deleted_at
          ? null
          : (existing?.planUpdatedAt ?? null),
        checkInIds: remote.deleted_at ? [] : (existing?.checkInIds ?? []),
      };
      const result = await mergeWalkEntries([merged], expected);
      if (result.conflicts.length)
        throw new Error(
          "A local edit happened while restoring. It was preserved. Refresh and review both copies.",
        );
    }
    const a = (s.accounts[owner] ??= emptyAccount());
    s.ownership[remote.id] = owner;
    a.bindings[remote.id] = {
      version: remote.version,
      acknowledgedMutationId: merged?.mutationId ?? null,
      deleted: !!remote.deleted_at,
    };
    delete a.pending[remote.id];
    delete a.conflicts[remote.id];
    await persistCloudState(s);
  });
}
/** Explicitly delete only the cloud copy; the device journal remains untouched. */
export async function removeCloudCopy(owner: string, remote: RemoteEntry) {
  if (remote.deleted_at)
    throw new Error("This cloud copy has already been removed.");
  if (remote.owner_id !== owner) throw new Error("Cloud account mismatch.");
  return withCloudLock(async () => {
    const state = await readCloudState();
    if (state.ownership[remote.id] && state.ownership[remote.id] !== owner)
      throw new Error("This entry belongs to another account.");
    const a = (state.accounts[owner] ??= emptyAccount());
    state.ownership[remote.id] = owner;
    const mutationId = journalUuid();
    a.pending[remote.id] = {
      id: remote.id,
      mutationId,
      localMutationId: mutationId,
      expectedVersion: remote.version,
      payload: null,
      deleted: true,
    };
    delete a.conflicts[remote.id];
    await persistCloudState(state);
  });
}
