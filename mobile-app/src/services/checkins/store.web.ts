import { normalizeCheckIn, type CheckIn } from "./types";
interface Stored {
  record: CheckIn;
  video: Blob;
  photo: Blob | null;
}
function db(): Promise<IDBDatabase> {
  return new Promise((resolve, reject) => {
    const r = indexedDB.open("benchmark-checkins", 1);
    r.onupgradeneeded = () =>
      r.result.createObjectStore("clips", { keyPath: "record.id" });
    r.onsuccess = () => resolve(r.result);
    r.onerror = () =>
      reject(
        new Error(
          "Browser storage is unavailable. Allow site storage and try again.",
        ),
      );
  });
}
async function readAll() {
  const d = await db();
  return new Promise<Stored[]>((resolve, reject) => {
    const tx = d.transaction("clips", "readonly");
    const r = tx.objectStore("clips").getAll();
    let value: Stored[] = [];
    r.onsuccess = () => {
      value = r.result;
    };
    tx.oncomplete = () => {
      d.close();
      resolve(value);
    };
    tx.onerror = tx.onabort = () => {
      d.close();
      reject(new Error("Could not read browser recordings. Please retry."));
    };
  });
}
function hydrate(s: Stored) {
  return {
    ...normalizeCheckIn(s.record),
    videoUri: URL.createObjectURL(s.video),
    photoUri: s.photo ? URL.createObjectURL(s.photo) : null,
  };
}
export function releaseCheckInMedia(rows: CheckIn[]) {
  rows.forEach((c) => {
    if (c.videoUri.startsWith("blob:")) URL.revokeObjectURL(c.videoUri);
    if (c.photoUri?.startsWith("blob:")) URL.revokeObjectURL(c.photoUri);
  });
}
export async function listCheckIns(
  mediaIds: string[] = [],
): Promise<CheckIn[]> {
  return (await readAll())
    .map((s) =>
      mediaIds.includes(s.record.id)
        ? hydrate(s)
        : { ...normalizeCheckIn(s.record), videoUri: "", photoUri: null },
    )
    .sort((a, b) => b.createdAt.localeCompare(a.createdAt));
}
async function mutate(fn: (s: IDBObjectStore) => void) {
  const d = await db();
  return new Promise<void>((resolve, reject) => {
    const tx = d.transaction("clips", "readwrite");
    fn(tx.objectStore("clips"));
    tx.oncomplete = () => {
      d.close();
      resolve();
    };
    tx.onerror = () => {
      d.close();
      reject(
        new Error(
          "Could not save this recording. Browser storage may be full. Your draft is still available.",
        ),
      );
    };
    tx.onabort = () => {
      d.close();
      reject(new Error("Storage operation was interrupted. Please retry."));
    };
  });
}
export async function saveCheckIn(c: CheckIn) {
  const video = await (await fetch(c.videoUri)).blob();
  if (!video.size)
    throw new Error("This video is empty. Please choose another recording.");
  const photo = c.photoUri ? await (await fetch(c.photoUri)).blob() : null;
  await mutate((s) => s.put({ record: c, video, photo }));
}
export async function updateCheckIn(c: CheckIn) {
  const d = await db();
  return new Promise<void>((resolve, reject) => {
    // Read and replace under one write lock: a concurrent delete must not resurrect media.
    const tx = d.transaction("clips", "readwrite"),
      store = tx.objectStore("clips"),
      r = store.get(c.id);
    let failure: Error | undefined;
    r.onsuccess = () => {
      const stored = r.result as Stored | undefined;
      if (!stored) {
        failure = new Error("This recording was removed.");
        tx.abort();
        return;
      }
      store.put({ ...stored, record: c });
    };
    tx.oncomplete = () => {
      d.close();
      resolve();
    };
    tx.onerror = tx.onabort = () => {
      d.close();
      reject(
        failure ??
          new Error(
            "Could not save this recording. Your changes are still here; please retry.",
          ),
      );
    };
  });
}
export async function deleteCheckIn(id: string) {
  await mutate((s) => s.delete(id));
}
