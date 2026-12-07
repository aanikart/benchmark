export type ApiQuota = "outing" | "voice_turn" | "voice_session";

export type AdmissionResult =
  | { allowed: true }
  | {
      allowed: false;
      code: "AUTH_REQUIRED" | "RATE_LIMITED" | "ADMISSION_UNAVAILABLE";
      retryAfterSeconds?: number;
    };

export type ApiAdmitter = (
  request: Request,
  quota: ApiQuota,
) => Promise<AdmissionResult>;

/**
 * Validates a Supabase access token and consumes its shared quota through an
 * authenticated Postgres RPC. The RPC uses auth.uid(), so callers cannot spend
 * another account's quota or supply an identity in the request body.
 */
export function createApiAdmitter(options: {
  supabaseUrl?: string;
  publishableKey?: string;
  fetch?: typeof fetch;
}): ApiAdmitter {
  const request = options.fetch ?? fetch;
  let endpoint: string | undefined;
  try {
    if (options.supabaseUrl?.trim()) {
      const parsed = new URL(options.supabaseUrl.trim());
      if (
        parsed.protocol === "https:" ||
        (parsed.protocol === "http:" &&
          ["localhost", "127.0.0.1"].includes(parsed.hostname))
      ) {
        endpoint = parsed.origin + "/rest/v1/rpc/benchmark_consume_api_quota";
      }
    }
  } catch {
    endpoint = undefined;
  }

  return async (incoming, quota) => {
    const authorization = incoming.headers.get("authorization")?.trim();
    if (!authorization || !/^Bearer\s+\S+$/i.test(authorization)) {
      return { allowed: false, code: "AUTH_REQUIRED" };
    }
    if (!endpoint || !options.publishableKey?.trim()) {
      return { allowed: false, code: "ADMISSION_UNAVAILABLE" };
    }

    const controller = new AbortController();
    const timer = setTimeout(() => controller.abort(), 5_000);
    try {
      const response = await request(endpoint, {
        method: "POST",
        headers: {
          apikey: options.publishableKey.trim(),
          Authorization: authorization,
          "Content-Type": "application/json",
        },
        body: JSON.stringify({ p_service: quota }),
        signal: controller.signal,
      });
      if (response.status === 401) {
        return { allowed: false, code: "AUTH_REQUIRED" };
      }
      if (!response.ok) {
        return { allowed: false, code: "ADMISSION_UNAVAILABLE" };
      }
      const body: unknown = await response.json().catch(() => null);
      const result = Array.isArray(body) ? body[0] : body;
      if (!result || typeof result !== "object") {
        return { allowed: false, code: "ADMISSION_UNAVAILABLE" };
      }
      const value = result as Record<string, unknown>;
      if (value.allowed === true) return { allowed: true };
      if (value.code === "AUTH_REQUIRED") {
        return { allowed: false, code: "AUTH_REQUIRED" };
      }
      if (value.code === "RATE_LIMITED") {
        const retryAfterSeconds =
          typeof value.retryAfterSeconds === "number" &&
          Number.isFinite(value.retryAfterSeconds)
            ? Math.max(1, Math.ceil(value.retryAfterSeconds))
            : undefined;
        return { allowed: false, code: "RATE_LIMITED", retryAfterSeconds };
      }
      return { allowed: false, code: "ADMISSION_UNAVAILABLE" };
    } catch {
      return { allowed: false, code: "ADMISSION_UNAVAILABLE" };
    } finally {
      clearTimeout(timer);
    }
  };
}
