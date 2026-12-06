import AsyncStorage from "@react-native-async-storage/async-storage";
import { Platform } from "react-native";
import { z } from "zod";
import {
  emptyCloudState,
  metadataSchema,
  remoteSchema,
  type CloudState,
} from "./model";
const KEY = "benchmark.cloud-outbox.v1";
const binding = z.object({
  version: z.number().int().nonnegative(),
  acknowledgedMutationId: z.string().nullable(),
  deleted: z.boolean(),
});
const pending = z.object({
  id: z.string().uuid(),
  mutationId: z.string().uuid(),
  localMutationId: z.string().uuid(),
  expectedVersion: z.number().int().nonnegative(),
  payload: metadataSchema.nullable(),
  deleted: z.boolean(),
});
const schema = z.object({
  version: z.literal(1),
  ownership: z.record(z.string(), z.string().uuid()),
  accounts: z.record(
    z.string(),
    z.object({
      bindings: z.record(z.string(), binding),
      pending: z.record(z.string(), pending),
      conflicts: z.record(z.string(), remoteSchema),
      lastError: z.string().nullable(),
    }),
  ),
});
let queue: Promise<unknown> = Promise.resolve();
let activeLease: string | null = null;
const web = () => Platform.OS === "web";
function requireBrowserStorage() {
  if (web() && typeof indexedDB === "undefined")
    throw new Error(
      "This browser cannot store pending backups. Use a browser with IndexedDB enabled. Your journal has not been changed.",
    );
}
function parse(raw: unknown): CloudState {
  if (raw === undefined || raw === null) return emptyCloudState();
  try {
    return schema.parse(typeof raw === "string" ? JSON.parse(raw) : raw);
  } catch {
    throw new Error(
      "Cloud queue could not be read. Existing local data has not been replaced.",
    );
  }
}
async function db() {
  return new Promise<IDBDatabase>((resolve, reject) => {
    const request = indexedDB.open(KEY, 1);
    request.onupgradeneeded = () => request.result.createObjectStore("state");
    request.onsuccess = () => resolve(request.result);
    request.onerror = () =>
      reject(
        new Error(
          "Browser cloud storage is unavailable. Your journal remains local.",
        ),
      );
    request.onblocked = () =>
      reject(new Error("Close other Benchmark tabs and retry cloud storage."));
  });
}
async function transaction<T>(
  mode: IDBTransactionMode,
  work: (
    store: IDBObjectStore,
    done: (value: T) => void,
    fail: (e: Error) => void,
  ) => void,
): Promise<T> {
  const d = await db();
  return new Promise<T>((resolve, reject) => {
    const tx = d.transaction("state", mode);
    let result: T;
    let failure: Error | undefined;
    const fail = (e: Error) => {
      failure = e;
      tx.abort();
    };
    tx.oncomplete = () => {
      d.close();
      resolve(result);
    };
    tx.onabort = tx.onerror = () => {
      d.close();
      reject(
        failure ??
          new Error(
            "Cloud queue could not be saved. Your local entries have not been removed.",
          ),
      );
    };
    try {
      work(
        tx.objectStore("state"),
        (v) => {
          result = v;
        },
        fail,
      );
    } catch (e) {
      fail(e instanceof Error ? e : new Error("Cloud storage failed."));
    }
  });
}
export async function readCloudState(): Promise<CloudState> {
  requireBrowserStorage();
  if (!web()) return parse(await AsyncStorage.getItem(KEY));
  const value = await transaction<unknown>("readonly", (s, done) => {
    const r = s.get("data");
    r.onsuccess = () => done(r.result);
  });
  return parse(value ?? (await AsyncStorage.getItem(KEY)));
}
export async function persistCloudState(state: CloudState) {
  requireBrowserStorage();
  const checked = schema.parse(state);
  if (!web()) {
    await AsyncStorage.setItem(KEY, JSON.stringify(checked));
    return;
  }
  const token = activeLease;
  if (!token)
    throw new Error("Cloud storage requires an active sync transaction.");
  await transaction<void>("readwrite", (s, done, fail) => {
    const r = s.get("lease");
    r.onsuccess = () => {
      if (r.result?.token !== token || r.result.expires < Date.now()) {
        fail(
          new Error(
            "Cloud operation lost its lock. Pending work was retained; refresh and retry.",
          ),
        );
        return;
      }
      s.put(checked, "data");
      s.put({ token, expires: Date.now() + 60000 }, "lease");
      done();
    };
  });
}
async function lease(token: string, mode: "acquire" | "renew" | "release") {
  await transaction<void>("readwrite", (s, done, fail) => {
    const r = s.get("lease");
    r.onsuccess = () => {
      const prior = r.result;
      if (mode === "acquire") {
        if (prior && prior.expires > Date.now()) {
          fail(new Error("Another tab is syncing. Wait a moment and retry."));
          return;
        }
        s.put({ token, expires: Date.now() + 60000 }, "lease");
      } else if (prior?.token === token) {
        if (mode === "release") s.delete("lease");
        else if (prior.expires > Date.now())
          s.put({ token, expires: Date.now() + 60000 }, "lease");
        else
          fail(new Error("Cloud operation expired. Retry the pending backup."));
      }
      done();
    };
  });
}
/** IndexedDB lease works on localhost AND HTTP LAN; every state write verifies ownership.
 * A suspended tab cannot publish an acknowledgement after another tab acquires the lease.
 */
export function withCloudLock<T>(fn: () => Promise<T>): Promise<T> {
  const run = async () => {
    requireBrowserStorage();
    if (!web()) return fn();
    const token = `${Date.now()}-${Math.random()}`;
    await lease(token, "acquire");
    activeLease = token;
    const heartbeat = setInterval(() => {
      void lease(token, "renew").catch(() => {});
    }, 10000);
    try {
      return await fn();
    } finally {
      clearInterval(heartbeat);
      activeLease = null;
      await lease(token, "release").catch(() => {});
    }
  };
  const r = queue.then(run, run);
  queue = r.catch(() => {});
  return r;
}
