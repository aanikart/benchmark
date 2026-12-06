import { LIMITS, OutingError, RouteRejection } from "./contracts.ts";
import type { LonLat, RouteResult } from "./contracts.ts";
import type { RouteFn } from "./compareSearch.ts";
import { ORS_URL, buildOrsRequest, normalizeOrsRoute } from "./orsAdapter.ts";

export interface OrsClientOptions {
  apiKey: string;
  fetch: typeof fetch;
  /** Called once per outgoing provider request, before it is sent (budget charging, logging). */
  onCall?: (waypoints: number) => void | Promise<void>;
  now?: () => Date;
  cacheTtlMs?: number;
  cacheMaxEntries?: number;
}

/**
 * Server-side openrouteservice client. The key is a server secret: this module must never be
 * constructed inside the mobile bundle. At most one request per call; no automatic retries.
 */
export function makeOrsRoute(opts: OrsClientOptions): RouteFn {
  const now = () => (opts.now?.() ?? new Date()).getTime();
  const ttl = opts.cacheTtlMs ?? 10 * 60_000;
  const maxEntries = opts.cacheMaxEntries ?? 128;
  const cache = new Map<string, { expires: number; route: RouteResult }>();
  let retryAt = 0;
  return async (coordinates: readonly LonLat[], signal?: AbortSignal) => {
    signal?.throwIfAborted();
    const body = buildOrsRequest(coordinates);
    // Exact ordered coordinates and all routing options; never round a requested stop.
    const key = JSON.stringify(body);
    const cached = cache.get(key);
    if (cached && cached.expires > now()) {
      cache.delete(key);
      cache.set(key, cached);
      return cached.route; // Keep the original fetchedAt, including on cache hits.
    }
    cache.delete(key);
    if (retryAt > now()) {
      throw new OutingError("RATE_LIMITED", "The routing service is limiting requests.", Math.ceil((retryAt - now()) / 1000));
    }
    await opts.onCall?.(coordinates.length);
    const timeout = AbortSignal.timeout(LIMITS.routeDeadlineMs);
    const combined = signal ? AbortSignal.any([signal, timeout]) : timeout;
    let res: Response;
    try {
      res = await opts.fetch(ORS_URL, {
        method: "POST",
        headers: { Authorization: opts.apiKey, "Content-Type": "application/json" },
        body: JSON.stringify(body),
        signal: combined,
      });
    } catch {
      throw new OutingError("SOURCE_UNAVAILABLE", "The routing service did not respond in time.");
    }
    if (res.status === 429) {
      const header = res.headers.get("retry-after");
      const seconds = Number(header);
      const retry = header && Number.isFinite(seconds) ? seconds : (Date.parse(header ?? "") - now()) / 1000;
      const wait = Number.isFinite(retry) && retry > 0 ? Math.ceil(retry) : 60;
      retryAt = now() + wait * 1000;
      throw new OutingError(
        "RATE_LIMITED",
        "The routing service is limiting requests.",
        wait,
      );
    }
    if (res.status === 401 || res.status === 403) {
      throw new OutingError("SERVICE_NOT_CONFIGURED", "The walking route service needs its credentials updated.");
    }
    if (res.status >= 500) throw new OutingError("SOURCE_UNAVAILABLE", "The routing service is unavailable.");
    let json: unknown;
    try {
      json = await res.json();
    } catch {
      throw new RouteRejection("MALFORMED_ROUTE");
    }
    if (!res.ok) {
      const err = (json as { error?: { code?: number; message?: string } })?.error;
      const code = err?.code;
      // 2010: no routable point within the snapping radius. 2009: no route between points.
      if (code === 2010) {
        const idx = [...(err?.message ?? "").matchAll(/coordinate (\d+)/g)].map((m) => Number(m[1]));
        throw new RouteRejection("NO_ROUTABLE_POINT", undefined, idx);
      }
      if (code === 2009) throw new RouteRejection("NO_ROUTE");
      throw new RouteRejection(`PROVIDER_${res.status}`);
    }
    const result = normalizeOrsRoute(json, coordinates, new Date(now()).toISOString());
    if (!signal?.aborted && ttl > 0 && maxEntries > 0) {
      cache.set(key, { expires: now() + ttl, route: result });
      while (cache.size > maxEntries) cache.delete(cache.keys().next().value!);
    }
    return result;
  };
}
