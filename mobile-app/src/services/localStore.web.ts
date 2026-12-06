import { LIMITS, outingSnapshotSchema, returnModeSchema } from "../../shared/contracts";
import type { OutingSnapshot } from "../../shared/contracts";
import type { SavedOutingRow } from "./localStore";
export type { SavedOutingRow, SyncState } from "./localStore";

const KEY = "benchmark.saved-outings.v1";
function read(): SavedOutingRow[] {
  if (typeof window === "undefined") return [];
  const raw = window.localStorage.getItem(KEY);
  if (!raw) return [];
  const rows: unknown = JSON.parse(raw);
  if (!Array.isArray(rows)) throw new Error("Saved walks could not be read in this browser.");
  return rows.map((row) => {
    if (!row || typeof row.id !== "string" || typeof row.name !== "string" || typeof row.note !== "string" ||
      typeof row.updatedAt !== "string" || !Number.isFinite(Date.parse(row.updatedAt)) ||
      typeof row.savedAt !== "string" || !Number.isFinite(Date.parse(row.savedAt)) ||
      !returnModeSchema.safeParse(row.returnMode).success) {
      throw new Error("A saved walk could not be read in this browser.");
    }
    const parsed = outingSnapshotSchema.safeParse(row.snapshot);
    return { ...row, snapshot: parsed.success ? parsed.data : null } as SavedOutingRow;
  });
}
function write(rows: SavedOutingRow[]) {
  try { window.localStorage.setItem(KEY, JSON.stringify(rows)); }
  catch { throw new Error("This browser could not save the walk. Check available storage and try again."); }
}
export function newUuid() {
  if (typeof crypto !== "undefined" && crypto.randomUUID) return crypto.randomUUID();
  // Local record ID, not an authentication token; also works on HTTP LAN previews.
  return "xxxxxxxx-xxxx-4xxx-yxxx-xxxxxxxxxxxx".replace(/[xy]/g, (c) => {
    const r = Math.floor(Math.random() * 16);
    return (c === "x" ? r : (r & 3) | 8).toString(16);
  });
}
export function validateName(name: string) { return name.trim().length >= 1 && name.trim().length <= 80; }
export async function insertOuting(input: {id: string; name: string; note: string; snapshot: OutingSnapshot}) {
  const snapshot = outingSnapshotSchema.parse(input.snapshot);
  if (JSON.stringify(snapshot).length > LIMITS.maxSnapshotBytes) throw new Error("This outing is too large to save.");
  if (!validateName(input.name) || input.note.length > LIMITS.maxNoteLength) throw new Error("Invalid name or note.");
  const rows = read();
  if (rows.some((r) => r.id === input.id)) throw new Error("This walk is already saved.");
  write([...rows, {id: input.id, name: input.name.trim(), note: input.note, snapshot, returnMode: snapshot.returnMode,
    savedAt: snapshot.savedAt, updatedAt: snapshot.savedAt, syncState: "local-only"}]);
}
export async function listOutings() { return read().sort((a,b) => b.updatedAt.localeCompare(a.updatedAt)).slice(0,20); }
export async function getOuting(id: string) { return read().find((r) => r.id === id) ?? null; }
export async function updateOutingText(id: string, name: string, note: string) {
  if (!validateName(name) || note.length > LIMITS.maxNoteLength) throw new Error("Invalid name or note.");
  const rows = read();
  if (!rows.some((r) => r.id === id)) throw new Error("This walk is no longer saved.");
  write(rows.map((r) => r.id === id ? {...r, name: name.trim(), note, updatedAt: new Date().toISOString()} : r));
}
export async function deleteOuting(id: string) { write(read().filter((r) => r.id !== id)); }
