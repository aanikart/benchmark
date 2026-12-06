import AsyncStorage from "@react-native-async-storage/async-storage";
import * as FileSystem from "expo-file-system/legacy";
import { normalizeCheckIn, type CheckIn } from "./types";
const KEY = "benchmark-checkins-v1";
let queue: Promise<unknown> = Promise.resolve();
async function locked<T>(fn: () => Promise<T>): Promise<T> {
  const job = queue.then(fn, fn);
  queue = job.catch(() => {});
  return job;
}
export async function listCheckIns(_mediaIds?: string[]): Promise<CheckIn[]> {
  const raw = await AsyncStorage.getItem(KEY);
  return raw
    ? (JSON.parse(raw) as CheckIn[])
        .map(normalizeCheckIn)
        .sort((a, b) => b.createdAt.localeCompare(a.createdAt))
    : [];
}
export async function saveCheckIn(c: CheckIn) {
  return locked(async () => {
    if (!FileSystem.documentDirectory)
      throw new Error("Local file storage is unavailable.");
    const dir = FileSystem.documentDirectory + "checkins/" + c.id + "/";
    await FileSystem.makeDirectoryAsync(dir, { intermediates: true });
    const video =
      dir + "video." + (c.videoUri.split(".").pop()?.split("?")[0] || "mp4");
    const photo = c.photoUri ? dir + "setup.jpg" : null;
    try {
      await FileSystem.copyAsync({ from: c.videoUri, to: video });
      if (photo && c.photoUri)
        await FileSystem.copyAsync({ from: c.photoUri, to: photo });
      const rows = await listCheckIns();
      await AsyncStorage.setItem(
        KEY,
        JSON.stringify([{ ...c, videoUri: video, photoUri: photo }, ...rows]),
      );
    } catch (e) {
      await FileSystem.deleteAsync(dir, { idempotent: true }).catch(() => {});
      throw e;
    }
  });
}
export async function updateCheckIn(c: CheckIn) {
  return locked(async () => {
    const rows = await listCheckIns();
    if (!rows.some((x) => x.id === c.id))
      throw new Error("This recording was removed.");
    await AsyncStorage.setItem(
      KEY,
      JSON.stringify(rows.map((x) => (x.id === c.id ? c : x))),
    );
  });
}
export async function deleteCheckIn(id: string) {
  return locked(async () => {
    const rows = await listCheckIns();
    if (FileSystem.documentDirectory)
      await FileSystem.deleteAsync(
        FileSystem.documentDirectory + "checkins/" + id,
        { idempotent: true },
      );
    await AsyncStorage.setItem(
      KEY,
      JSON.stringify(rows.filter((x) => x.id !== id)),
    );
  });
}

export function releaseCheckInMedia(_rows: CheckIn[]) {}
