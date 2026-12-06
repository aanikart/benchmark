import "react-native-url-polyfill/auto";
import AsyncStorage from "@react-native-async-storage/async-storage";
import { createClient, type SupabaseClient } from "@supabase/supabase-js";
import { remoteSchema, type CloudTransport, type WriteResult } from "./model";
import { authDeadlineFetch } from "./authFetch";
const url = process.env.EXPO_PUBLIC_SUPABASE_URL;
const key = process.env.EXPO_PUBLIC_SUPABASE_PUBLISHABLE_KEY;
let instance: SupabaseClient | null = null;
export function cloudConfigured() {
  if (!url || !key) return false;
  try {
    const parsed = new URL(url);
    return (
      parsed.protocol === "https:" ||
      (parsed.protocol === "http:" &&
        ["localhost", "127.0.0.1"].includes(parsed.hostname))
    );
  } catch {
    return false;
  }
}
export function cloudClient() {
  if (!cloudConfigured() || !url || !key) return null;
  instance ??= createClient(url, key, {
    global: { fetch: authDeadlineFetch },
    auth: {
      storage: AsyncStorage,
      persistSession: true,
      autoRefreshToken: true,
      detectSessionInUrl: false,
      storageKey: "benchmark.auth.v1",
    },
  });
  return instance;
}
function serviceError(code?: string) {
  return new Error(
    code === "PGRST202" || code === "PGRST205" || code === "42P01"
      ? "Backup isn’t ready in this build. Your notes stay on this device."
      : "Could not reach the cloud service. Your pending changes remain on this device; sign in again or retry.",
  );
}
function parseRemote(data: unknown) {
  const result = remoteSchema.safeParse(data);
  if (!result.success)
    throw new Error(
      "A cloud entry uses an unsupported or invalid format. Your backup was not treated as empty, and nothing was imported.",
    );
  return result.data;
}
async function deadline<T>(
  work: (signal: AbortSignal) => PromiseLike<T>,
): Promise<T> {
  const c = new AbortController();
  const timer = setTimeout(() => c.abort(), 15000);
  try {
    return await work(c.signal);
  } finally {
    clearTimeout(timer);
  }
}
export function transportFor(owner: string): CloudTransport {
  async function client() {
    const c = cloudClient();
    if (!c) throw new Error("Cloud backup is not configured.");
    const { data } = await c.auth.getSession();
    if (data.session?.user.id !== owner || !data.session.access_token)
      throw new Error(
        "Account changed. Sign in to the original account to resume its queue.",
      );
    return { c, token: data.session.access_token };
  }
  return {
    push: async (p) => {
      const { c, token } = await client();
      const { data, error } = await deadline((signal) =>
        c
          .rpc("benchmark_apply_walk_entry", {
            p_id: p.id,
            p_mutation_id: p.mutationId,
            p_expected_version: p.expectedVersion,
            p_deleted: p.deleted,
            p_payload: p.payload,
          })
          .setHeader("Authorization", `Bearer ${token}`)
          .abortSignal(signal),
      );
      if (error) throw serviceError(error.code);
      if (
        data?.status === "applied" &&
        Number.isInteger(data.version) &&
        data.version > 0
      )
        return data as WriteResult;
      if (data?.status === "conflict") {
        const current = parseRemote(data.current);
        if (current.owner_id !== owner || current.id !== p.id)
          throw new Error(
            "Cloud ownership mismatch. No local data was changed.",
          );
        return { status: "conflict", current };
      }
      throw new Error(
        "Cloud returned an unexpected response. Your queue was retained.",
      );
    },
    pull: async () => {
      const all = [];
      for (let start = 0; ; start += 500) {
        const { c, token } = await client();
        const { data, error } = await deadline((signal) =>
          c
            .from("benchmark_walk_entries")
            .select("id,owner_id,version,deleted_at,updated_at,payload")
            .eq("owner_id", owner)
            .order("id")
            .range(start, start + 499)
            .setHeader("Authorization", `Bearer ${token}`)
            .abortSignal(signal),
        );
        if (error) throw serviceError(error.code);
        const rows = (data ?? []).map((r) => parseRemote(r));
        if (rows.some((r) => r.owner_id !== owner))
          throw new Error(
            "Cloud ownership mismatch. No records were imported.",
          );
        all.push(...rows);
        if (rows.length < 500) return all;
        if (start >= 9500)
          throw new Error(
            "Cloud history exceeds this prototype’s restore limit. No automatic merge was performed.",
          );
      }
    },
  };
}
