import AsyncStorage from "@react-native-async-storage/async-storage";
import { Platform } from "react-native";
import {
  journalSnapshotSchema,
  walkEntrySchema,
  validWalkDate,
  type JournalSnapshot,
  type WalkEntry,
  type WalkEntryDraft,
} from "./types";
export const JOURNAL_KEY = "benchmark.walk-entries.v1";
const SIGNAL = JOURNAL_KEY + ".changed";
const listeners = new Set<() => void>();
let queue: Promise<unknown> = Promise.resolve();
export function journalUuid() {
  return "xxxxxxxx-xxxx-4xxx-yxxx-xxxxxxxxxxxx".replace(/[xy]/g, (c) => {
    const n = Math.floor(Math.random() * 16);
    return (c === "x" ? n : (n & 3) | 8).toString(16);
  });
}
export function subscribeJournal(listener: () => void) {
  listeners.add(listener);
  const onStorage = (e: StorageEvent) => {
    if (e.key === SIGNAL || e.key === JOURNAL_KEY) listener();
  };
  if (Platform.OS === "web" && typeof window !== "undefined")
    window.addEventListener("storage", onStorage);
  return () => {
    listeners.delete(listener);
    if (Platform.OS === "web" && typeof window !== "undefined")
      window.removeEventListener("storage", onStorage);
  };
}
function notify() {
  for (const listener of listeners) {
    try {
      listener();
    } catch {}
  }
  if (Platform.OS === "web") {
    try {
      window.localStorage.setItem(SIGNAL, journalUuid());
    } catch {
      /* Persistence succeeded; notification is best effort. */
    }
  }
}
function parse(raw: unknown): JournalSnapshot {
  if (raw === undefined || raw === null)
    return { schemaVersion: 1, entries: [] };
  try {
    return journalSnapshotSchema.parse(
      typeof raw === "string" ? JSON.parse(raw) : raw,
    );
  } catch {
    throw new Error(
      "Walk entries could not be read. Existing data has not been replaced.",
    );
  }
}
function webDb(): Promise<IDBDatabase> {
  return new Promise((resolve, reject) => {
    const request = indexedDB.open("benchmark-walk-journal", 1);
    request.onupgradeneeded = () => request.result.createObjectStore("journal");
    request.onsuccess = () => resolve(request.result);
    request.onerror = () =>
      reject(
        new Error(
          "Browser journal storage could not open. Please allow site storage and retry.",
        ),
      );
    request.onblocked = () =>
      reject(
        new Error(
          "Close older Benchmark tabs, then retry opening the journal.",
        ),
      );
  });
}
function legacyWeb() {
  return window.localStorage.getItem(JOURNAL_KEY);
}
async function read(): Promise<JournalSnapshot> {
  if (Platform.OS !== "web")
    return parse(await AsyncStorage.getItem(JOURNAL_KEY));
  const db = await webDb();
  return new Promise((resolve, reject) => {
    const tx = db.transaction("journal", "readonly"),
      r = tx.objectStore("journal").get(JOURNAL_KEY);
    let snapshot: JournalSnapshot;
    let error: unknown;
    r.onsuccess = () => {
      try {
        snapshot = parse(r.result ?? legacyWeb());
      } catch (e) {
        error = e;
        tx.abort();
      }
    };
    tx.oncomplete = () => {
      db.close();
      resolve(snapshot!);
    };
    tx.onerror = tx.onabort = () => {
      db.close();
      reject(
        error ?? new Error("Walk entries could not be read. Please retry."),
      );
    };
  });
}
type Mutation<T> = { snapshot: JournalSnapshot; result: T; changed: boolean };
function mutate<T>(fn: (snapshot: JournalSnapshot) => Mutation<T>): Promise<T> {
  const run = async () => {
    if (Platform.OS !== "web") {
      const mutation = fn(await read());
      if (mutation.changed) {
        await AsyncStorage.setItem(
          JOURNAL_KEY,
          JSON.stringify(journalSnapshotSchema.parse(mutation.snapshot)),
        );
        notify();
      }
      return mutation.result;
    }
    // The entire read/compare/write is one IndexedDB readwrite transaction, also across tabs and HTTP LAN previews.
    const db = await webDb();
    return new Promise<T>((resolve, reject) => {
      const tx = db.transaction("journal", "readwrite"),
        store = tx.objectStore("journal"),
        r = store.get(JOURNAL_KEY);
      let mutation: Mutation<T>;
      let error: unknown;
      r.onsuccess = () => {
        try {
          mutation = fn(parse(r.result ?? legacyWeb()));
          if (mutation.changed)
            store.put(
              journalSnapshotSchema.parse(mutation.snapshot),
              JOURNAL_KEY,
            );
        } catch (e) {
          error = e;
          tx.abort();
        }
      };
      tx.oncomplete = () => {
        db.close();
        if (mutation!.changed) {
          try {
            window.localStorage.removeItem(JOURNAL_KEY);
          } catch {}
          notify();
        }
        resolve(mutation!.result);
      };
      tx.onerror = tx.onabort = () => {
        db.close();
        reject(
          error ??
            new Error(
              "Could not save the walk entry. Check browser storage and retry.",
            ),
        );
      };
    });
  };
  const result = queue.then(run, run);
  queue = result.catch(() => {});
  return result;
}
export async function readJournalSnapshot(): Promise<JournalSnapshot> {
  await queue;
  return read();
}
export async function listWalkEntries() {
  return (await readJournalSnapshot()).entries
    .filter((e) => !e.deletedAt)
    .sort(
      (a, b) =>
        b.walkDate.localeCompare(a.walkDate) ||
        b.updatedAt.localeCompare(a.updatedAt),
    );
}
export async function getWalkEntry(id: string) {
  return (await listWalkEntries()).find((e) => e.id === id) ?? null;
}
export async function saveWalkEntry(
  draft: WalkEntryDraft,
  expectedMutationId?: string,
): Promise<WalkEntry> {
  if (!validWalkDate(draft.walkDate))
    throw new Error("Confirm a real walk date on or before today.");
  return mutate((snapshot) => {
    const prior = snapshot.entries.find((e) => e.id === draft.id);
    if (
      prior &&
      (prior.deletedAt ||
        !expectedMutationId ||
        prior.mutationId !== expectedMutationId)
    )
      throw new Error(
        "This entry changed elsewhere. Reopen it before saving; your draft has not been applied.",
      );
    if (!prior && expectedMutationId)
      throw new Error("This entry is no longer available.");
    const now = new Date().toISOString(),
      next = walkEntrySchema.parse({
        ...draft,
        schemaVersion: 1,
        revision: (prior?.revision ?? 0) + 1,
        mutationId: journalUuid(),
        createdAt: prior?.createdAt ?? now,
        updatedAt: now,
        deletedAt: null,
      });
    return {
      snapshot: {
        schemaVersion: 1,
        entries: [...snapshot.entries.filter((e) => e.id !== next.id), next],
      },
      result: next,
      changed: true,
    };
  });
}
export async function deleteWalkEntry(id: string, expectedMutationId: string) {
  return mutate((snapshot) => {
    const prior = snapshot.entries.find((e) => e.id === id);
    if (!prior || prior.deletedAt)
      return { snapshot, result: undefined, changed: false };
    if (prior.mutationId !== expectedMutationId)
      throw new Error(
        "This entry changed elsewhere. Reopen it before deleting.",
      );
    const now = new Date().toISOString();
    const tombstone: WalkEntry = {
      ...prior,
      title: "Removed walk entry",
      note: "",
      checkInIds: [],
      planId: null,
      planUpdatedAt: null,
      feeling: null,
      routeChanged: false,
      deletedAt: now,
      updatedAt: now,
      revision: prior.revision + 1,
      mutationId: journalUuid(),
    };
    return {
      snapshot: {
        schemaVersion: 1,
        entries: snapshot.entries.map((e) => (e.id === id ? tombstone : e)),
      },
      result: undefined,
      changed: true,
    };
  });
}
/** Apply remote/import changes only if the local record still matches the caller's observed snapshot. */
export async function mergeWalkEntries(
  incoming: WalkEntry[],
  expectedSnapshot: JournalSnapshot,
): Promise<{ merged: string[]; conflicts: string[] }> {
  const checked = journalSnapshotSchema.parse({
      schemaVersion: 1,
      entries: incoming,
    }),
    expected = journalSnapshotSchema.parse(expectedSnapshot);
  return mutate((current) => {
    const records = new Map(current.entries.map((e) => [e.id, e])),
      base = new Map(expected.entries.map((e) => [e.id, e]));
    const merged: string[] = [],
      conflicts: string[] = [];
    for (const next of checked.entries) {
      const local = records.get(next.id),
        prior = base.get(next.id);
      if (local?.mutationId === next.mutationId) continue;
      if (
        local?.mutationId !== prior?.mutationId ||
        (local?.deletedAt && !next.deletedAt)
      ) {
        conflicts.push(next.id);
        continue;
      }
      records.set(next.id, next);
      merged.push(next.id);
    }
    return {
      snapshot: { schemaVersion: 1, entries: [...records.values()] },
      result: { merged, conflicts },
      changed: merged.length > 0,
    };
  });
}
