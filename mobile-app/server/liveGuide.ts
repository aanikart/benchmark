import { liveSessionConfig, type LIVE_VOICES } from "../shared/liveGuide.ts";

export async function createLiveSecret(key: string, voice: typeof LIVE_VOICES[number], signal: AbortSignal, fetcher = fetch) {
  const res = await fetcher("https://api.openai.com/v1/realtime/client_secrets", {
    method: "POST", signal: AbortSignal.any([signal, AbortSignal.timeout(10_000)]),
    headers: { Authorization: `Bearer ${key}`, "Content-Type": "application/json" },
    body: JSON.stringify({ expires_after: { anchor: "created_at", seconds: 30 }, session: liveSessionConfig(voice) }),
  });
  if (!res.ok) throw new Error("Voice could not connect");
  const data = await res.json();
  if (typeof data.value !== "string" || !data.value || typeof data.expires_at !== "number") throw new Error("Invalid session");
  // Return only the short-lived session credential. Never return the standard API key/config.
  return { value: data.value, expires_at: data.expires_at };
}
