import { cloudClient } from "./client";

/** Returns the current Supabase access token without exposing session internals to callers. */
export async function currentAccessToken(): Promise<string | null> {
  const client = cloudClient();
  if (!client) return null;
  const { data, error } = await client.auth.getSession();
  if (error) return null;
  return data.session?.access_token ?? null;
}
