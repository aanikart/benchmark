/** Server-only service used by Expo API routes and the optional standalone dev server.
 * In-memory limits are for local development, not a multi-tenant production deployment.
 */
import type { Catalog } from "../shared/contracts.ts";
import { MAX_REQUEST_BYTES, handleOutingRequest, requestSchema } from "../shared/handler.ts";
import { makeOrsRoute } from "../shared/orsClient.ts";
import { CATALOG_TTL_MS, fetchCatalog } from "../shared/overpassClient.ts";
import type { ApiAdmitter } from "./apiAdmission.ts";

interface Options {
  apiKey?: string;
  catalog: Catalog;
  fetch: typeof fetch;
  admit?: ApiAdmitter;
  now?: () => number;
  log?: (entry: Record<string, unknown>) => void;
}

function json(body: unknown, status = 200, headers: Record<string, string> = {}) {
  return Response.json(body, { status, headers: { "Cache-Control": "no-store", ...headers } });
}
function failure(code: string, message: string, status: number, retryAfterSeconds?: number) {
  return json({ ok: false, error: { code, message, retryAfterSeconds } }, status,
    retryAfterSeconds ? { "Retry-After": String(retryAfterSeconds) } : {});
}

export function createOutingService(opts: Options) {
  const now = opts.now ?? Date.now;
  const apiKey = opts.apiKey?.trim();
  let catalog = opts.catalog;
  let refreshing = false;
  let lastAttempt = -Infinity;
  let providerCalls = 0;
  let active = 0;
  const requests: number[] = [];
  const windowMs = 5 * 60_000;
  const route = makeOrsRoute({ apiKey: apiKey ?? "", fetch: opts.fetch, now: () => new Date(now()), onCall: () => { providerCalls++; } });

  async function getCatalog(regionId: string) {
    const fresh = catalog.origin === "live" && now() - Date.parse(catalog.fetchedAt) < CATALOG_TTL_MS;
    if (!fresh && !refreshing && now() - lastAttempt >= 60_000) {
      refreshing = true;
      lastAttempt = now();
      // Never make a place lookup or comparison wait for Overpass.
      void fetchCatalog(regionId, opts.fetch)
        .then((next) => { catalog = next; })
        .catch(() => opts.log?.({ event: "catalog_refresh", status: "unavailable" }))
        .finally(() => { refreshing = false; });
    }
    return catalog;
  }

  async function handle(request: Request): Promise<Response> {
    if (request.method === "GET") {
      return json({ ok: true, service: "benchmark-outing-api", routingAvailable: !!apiKey });
    }
    if (request.method !== "POST") return failure("INVALID_REQUEST", "Method not allowed.", 405);
    // Bound the streamed body as well as Content-Length; no unbounded request.json().
    let text = "";
    let size = 0;
    const reader = request.body?.getReader();
    try {
      if (!reader) return failure("INVALID_REQUEST", "A JSON request is required.", 400);
      const decoder = new TextDecoder();
      while (true) {
        const chunk = await reader.read();
        if (chunk.done) break;
        size += chunk.value.byteLength;
        if (size > MAX_REQUEST_BYTES) {
          void reader.cancel().catch(() => {});
          return failure("INVALID_REQUEST", "Request too large.", 413);
        }
        text += decoder.decode(chunk.value, { stream: true });
      }
      text += decoder.decode();
    } catch {
      return failure("INVALID_REQUEST", "Could not read the request.", 400);
    } finally {
      reader?.releaseLock();
    }
    let body: unknown;
    try { body = JSON.parse(text); }
    catch { return failure("INVALID_REQUEST", "Invalid JSON.", 400); }
    const parsed = requestSchema.safeParse(body);
    if (!parsed.success) return failure("INVALID_REQUEST", "The request was not understood.", 400);
    const req = parsed.data;
    const routing = req.action !== "places";
    if (routing && !apiKey) {
      return failure("SERVICE_NOT_CONFIGURED", "Walking routes are not configured yet.", 503);
    }
    if (routing && opts.admit) {
      const admission = await opts.admit(request, "outing");
      if (!admission.allowed) {
        if (admission.code === "AUTH_REQUIRED") {
          return failure("AUTH_REQUIRED", "Sign in to use live walking directions.", 401);
        }
        if (admission.code === "RATE_LIMITED") {
          return failure(
            "RATE_LIMITED",
            "Online route requests are temporarily limited. Try again shortly.",
            429,
            admission.retryAfterSeconds,
          );
        }
        return failure(
          "SOURCE_UNAVAILABLE",
          "Online routing is temporarily unavailable. Use the downloaded campus paths or retry.",
          503,
        );
      }
    }
    if (routing) {
      while (requests.length && requests[0] <= now() - windowMs) requests.shift();
      if (active >= 2 || requests.length >= 20) {
        const retry = active >= 2 ? 2 : Math.max(1, Math.ceil((requests[0] + windowMs - now()) / 1000));
        return failure("RATE_LIMITED", "Please wait before requesting another route.", 429, retry);
      }
      active++;
      requests.push(now());
    }
    const started = now();
    const before = providerCalls;
    try {
      const out = await handleOutingRequest(req, { getCatalog, route, now, signal: request.signal });
      opts.log?.({ event: "request", action: req.action, status: out.ok ? "ok" : out.error.code,
        ms: now() - started, providerCalls: providerCalls - before });
      if (out.ok) return json({ ...out, ...(req.action === "places" ? { routingAvailable: !!apiKey } : {}) });
      const status = out.error.code === "RATE_LIMITED" ? 429
        : out.error.code === "SOURCE_UNAVAILABLE" || out.error.code === "SERVICE_NOT_CONFIGURED" ? 503 : 422;
      return json(out, status, out.error.retryAfterSeconds ? { "Retry-After": String(out.error.retryAfterSeconds) } : {});
    } catch {
      return failure("SOURCE_UNAVAILABLE", "The route service is temporarily unavailable. Please retry.", 503);
    } finally {
      if (routing) active--;
    }
  }
  return { handle };
}
