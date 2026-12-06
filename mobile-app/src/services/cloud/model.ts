import { z } from "zod";
import type { WalkEntry } from "../journal/types";
export const metadataSchema = z
  .object({
    schemaVersion: z.literal(1),
    title: z.string().min(1).max(120),
    walkDate: z.iso.date(),
    createdAt: z.string().datetime(),
    routeChanged: z.boolean(),
    feeling: z
      .enum(["comfortable", "more-effort", "mixed", "prefer-not-to-say"])
      .nullable(),
    note: z.string().max(3000),
    hasLocalSources: z.boolean(),
  })
  .strict();
export type Metadata = z.infer<typeof metadataSchema>;
export const remoteSchema = z
  .object({
    id: z.string().uuid(),
    owner_id: z.string().uuid(),
    version: z.number().int().positive(),
    deleted_at: z.string().datetime({ offset: true }).nullable(),
    updated_at: z.string().datetime({ offset: true }),
    payload: metadataSchema.nullable(),
  })
  .refine((r) => (r.deleted_at ? r.payload === null : r.payload !== null));
export type RemoteEntry = z.infer<typeof remoteSchema>;
export interface Pending {
  id: string;
  mutationId: string;
  expectedVersion: number;
  localMutationId: string;
  payload: Metadata | null;
  deleted: boolean;
}
export interface Binding {
  version: number;
  acknowledgedMutationId: string | null;
  deleted: boolean;
}
export interface AccountState {
  bindings: Record<string, Binding>;
  pending: Record<string, Pending>;
  conflicts: Record<string, RemoteEntry>;
  lastError: string | null;
}
export interface CloudState {
  version: 1;
  ownership: Record<string, string>;
  accounts: Record<string, AccountState>;
}
export const emptyCloudState = (): CloudState => ({
  version: 1,
  ownership: {},
  accounts: {},
});
export const emptyAccount = (): AccountState => ({
  bindings: {},
  pending: {},
  conflicts: {},
  lastError: null,
});
export function metadataOf(e: WalkEntry): Metadata {
  return metadataSchema.parse({
    schemaVersion: 1,
    title: e.title,
    walkDate: e.walkDate,
    createdAt: e.createdAt,
    routeChanged: e.routeChanged,
    feeling: e.feeling,
    note: e.note,
    hasLocalSources: !!e.planId || e.checkInIds.length > 0,
  });
}
export function queueEntry(
  state: CloudState,
  owner: string,
  e: WalkEntry,
): CloudState {
  if (state.ownership[e.id] && state.ownership[e.id] !== owner)
    throw new Error(
      "This entry belongs to another cloud account on this device. It has not been queued.",
    );
  const next = JSON.parse(JSON.stringify(state)) as CloudState;
  const a = (next.accounts[owner] ??= emptyAccount());
  const binding = a.bindings[e.id];
  if (binding?.deleted && !e.deletedAt)
    throw new Error(
      "This cloud entry was deleted. It cannot be restored by a stale edit. Keep your local copy or create a new journal entry.",
    );
  if (a.conflicts[e.id])
    throw new Error("Resolve the cloud conflict before queueing another edit.");
  // An explicitly selected local deletion supersedes its unsent note body.
  // Keep the normal version check: an unknown server acknowledgement can still
  // produce a conflict, but the old private note is never sent as cleanup.
  if (e.deletedAt && a.pending[e.id] && !a.pending[e.id].deleted)
    delete a.pending[e.id];
  if (a.pending[e.id]) {
    if (a.pending[e.id].localMutationId === e.mutationId) return next;
    throw new Error(
      "A previous change is already queued. Sync or discard that queued change before queueing this newer local edit.",
    );
  }
  if (binding?.acknowledgedMutationId === e.mutationId) return next;
  next.ownership[e.id] = owner;
  a.pending[e.id] = {
    id: e.id,
    mutationId: e.mutationId,
    localMutationId: e.mutationId,
    expectedVersion: binding?.version ?? 0,
    payload: e.deletedAt ? null : metadataOf(e),
    deleted: !!e.deletedAt,
  };
  a.lastError = null;
  return next;
}
export type WriteResult =
  | { status: "applied"; version: number }
  | { status: "conflict"; current: RemoteEntry };
export interface CloudTransport {
  push: (p: Pending) => Promise<WriteResult>;
  pull: () => Promise<RemoteEntry[]>;
}
/** Each acknowledgement is persisted before moving on; a lost response retries the same mutation ID. */
export async function drainOutbox(
  state: CloudState,
  owner: string,
  transport: CloudTransport,
  persist: (s: CloudState) => Promise<void>,
  selectedIds?: readonly string[],
): Promise<CloudState> {
  const next = JSON.parse(JSON.stringify(state)) as CloudState;
  const a = (next.accounts[owner] ??= emptyAccount());
  a.lastError = null;
  for (const p of Object.values(a.pending)) {
    if (selectedIds && !selectedIds.includes(p.id)) continue;
    if (a.conflicts[p.id]) continue;
    try {
      const result = await transport.push(p);
      if (result.status === "conflict") {
        a.conflicts[p.id] = remoteSchema.parse(result.current);
      } else {
        a.bindings[p.id] = {
          version: result.version,
          acknowledgedMutationId: p.localMutationId,
          deleted: p.deleted,
        };
        delete a.pending[p.id];
        delete a.conflicts[p.id];
      }
      await persist(next);
    } catch (e) {
      a.lastError =
        e instanceof Error
          ? e.message
          : "Cloud connection failed. Queued changes remain on this device.";
      await persist(next);
      break;
    }
  }
  return next;
}
export function entrySyncLabel(state: CloudState, owner: string, e: WalkEntry) {
  const a = state.accounts[owner];
  if (a?.conflicts[e.id]) return "Conflict — local changes kept";
  if (a?.pending[e.id])
    return a.lastError ? "Pending — retry needed" : "Pending sync";
  const b = a?.bindings[e.id];
  if (!b) return "Saved locally";
  return b.acknowledgedMutationId === e.mutationId
    ? "Synced"
    : "Local changes — not queued";
}
