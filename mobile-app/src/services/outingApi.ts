import Constants from "expo-constants";
import { Platform } from "react-native";
import { z } from "zod";
import recorded from "../../data/recorded/overpass-stanford.json";
import {
  candidateRouteSchema,
  catalogSchema,
  comparisonSchema,
} from "../../shared/contracts";
import type { CandidateRoute, Catalog, Comparison, SeatingPrefs } from "../../shared/contracts";
import { normalizeOverpass } from "../../shared/normalizeOverpass";
import { compareRoutes, routeReturn } from "../../shared/compareSearch";
import { OutingError, RouteRejection } from "../../shared/contracts";
import { routeCampusPaths } from "./campusPaths";
import { QUERY_VERSION } from "../../shared/region";

export const REGION_ID = "stanford";
const CLIENT_DEADLINE_MS = 30_000; // slightly longer than the 25 s server deadline

/**
 * Where the route service lives.
 * - EXPO_PUBLIC_OUTING_API_URL, when set (e.g. the deployed Supabase function URL).
 * - Otherwise the Expo server, including its port or HTTPS tunnel.
 * The routing key never reaches the app either way.
 */
export function resolveApiUrl(explicit: string | undefined, host: string | undefined, development: boolean): string | null {
  if (explicit?.trim()) return explicit.trim();
  if (!development || !host) return null;
  try {
    // Expo hostUri is usually scheme-less; exp.direct tunnels terminate HTTPS.
    const normalized = host.replace(/^exp:/, "http:").replace(/^exps:/, "https:");
    const url = new URL(normalized.includes("://") ? normalized : `http://${normalized}`);
    if (url.hostname.endsWith(".exp.direct")) url.protocol = "https:";
    if (url.protocol !== "http:" && url.protocol !== "https:") return null;
    return `${url.origin}/outing-api`;
  } catch {
    return null;
  }
}

export class ApiError extends Error {
  constructor(
    readonly code: string,
    message: string,
    readonly retryAfterSeconds?: number,
    readonly failedEndpoints: readonly ("origin" | "destination")[] = [],
  ) {
    super(message);
    this.name = "ApiError";
  }
}

const errorSchema = z.object({
  ok: z.literal(false),
  error: z.object({
    code: z.string(),
    message: z.string(),
    retryAfterSeconds: z.number().optional(),
    failedEndpoints: z.array(z.enum(["origin", "destination"])).optional(),
  }),
});

function cancelled(): Error {
  return Object.assign(new Error("Request cancelled"), { name: "AbortError" });
}

async function post(body: object, signal?: AbortSignal, deadlineMs = CLIENT_DEADLINE_MS): Promise<unknown> {
  if (signal?.aborted) throw cancelled();
  const browserOrigin = Platform.OS === "web" && typeof window !== "undefined" ? window.location.origin : undefined;
  const url = resolveApiUrl(process.env.EXPO_PUBLIC_OUTING_API_URL, browserOrigin ?? Constants.expoConfig?.hostUri, !!browserOrigin || __DEV__);
  if (!url) throw new ApiError("SOURCE_UNAVAILABLE", "The route service is not configured.");
  let authorization: string | undefined;
  try {
    const { currentAccessToken } = await import("./cloud/sessionToken");
    const token = await currentAccessToken();
    if (token) authorization = "Bearer " + token;
  } catch {
    // A missing session means online routing will be rejected; downloaded routes remain available.
  }
  const timeout = new AbortController();
  const timer = setTimeout(() => timeout.abort(), deadlineMs);
  const onAbort = () => timeout.abort();
  signal?.addEventListener("abort", onAbort);
  let json: unknown;
  try {
    const res = await fetch(url, {
      method: "POST",
      headers: {
        "Content-Type": "application/json",
        ...(authorization ? { Authorization: authorization } : {}),
      },
      body: JSON.stringify(body),
      signal: timeout.signal,
    });
    // A proxy may return HTML for an outage. HTTP failures must never look like valid data.
    json = await res.json().catch(() => null);
    const err = errorSchema.safeParse(json);
    if (err.success) {
      const e = err.data.error;
      throw new ApiError(e.code, e.message, e.retryAfterSeconds, e.failedEndpoints);
    }
    if (!res.ok || json === null) throw new ApiError("SOURCE_UNAVAILABLE", "The route service is temporarily unavailable. Please retry.");
  } catch (e) {
    if (signal?.aborted) throw cancelled();
    if (e instanceof ApiError) throw e;
    throw new ApiError("SOURCE_UNAVAILABLE", "Couldn't reach the route service. Check your connection and retry.");
  } finally {
    clearTimeout(timer);
    signal?.removeEventListener("abort", onAbort);
  }
  return json;
}

export interface CatalogResult {
  catalog: Catalog;
  /** Connection and configuration failures are reported separately, without hiding places. */
  serviceIssue: string | null;
}

let bundled: Catalog | null = null;
/** A real OpenStreetMap download recorded earlier and shipped with the app (never invented). */
export function bundledCatalog(): Catalog {
  bundled ??= normalizeOverpass(recorded.response, {
    regionId: REGION_ID,
    queryVersion: QUERY_VERSION,
    fetchedAt: recorded.provenance.recordedAt,
    origin: "recorded",
    now: new Date(),
  });
  return bundled;
}

export async function fetchPlaces(signal?: AbortSignal): Promise<CatalogResult> {
  try {
    const json = await post({ action: "places", regionId: REGION_ID }, signal, 5_000);
    const parsed = z.object({ ok: z.literal(true), catalog: catalogSchema, routingAvailable: z.boolean().optional() }).parse(json);
    return { catalog: parsed.catalog, serviceIssue: parsed.routingAvailable === false ? "Live routing is unavailable." : null };
  } catch (e) {
    if (signal?.aborted) throw cancelled();
    return { catalog: bundledCatalog(), serviceIssue: e instanceof ApiError ? e.message : "Couldn't load updated places. Please retry." };
  }
}

export type Endpoint = { placeId: string };

interface RouteSources {
  catalog?: Catalog;
  preferDownloaded?: boolean;
}

async function withCampusFallback<T>(
  online: () => Promise<T>,
  local: () => Promise<T>,
  sources: RouteSources,
  signal?: AbortSignal,
) {
  if (signal?.aborted) throw cancelled();
  if (!sources.preferDownloaded) {
    try { return await online(); }
    catch (error) {
      if (signal?.aborted) throw cancelled();
      if (!(error instanceof ApiError) || !["SERVICE_NOT_CONFIGURED", "SOURCE_UNAVAILABLE", "RATE_LIMITED", "AUTH_REQUIRED"].includes(error.code)) throw error;
    }
  }
  try { return await local(); }
  catch (error) {
    if (signal?.aborted) throw cancelled();
    if (error instanceof OutingError) throw new ApiError(error.code, error.message, undefined, error.failedEndpoints);
    if (error instanceof RouteRejection) throw new ApiError("NO_ROUTABLE_POINT", "These points do not connect on the downloaded campus paths.");
    throw error;
  }
}

function endpoints(origin: Endpoint, destination: Endpoint, catalog: Catalog) {
  const placesById = new Map(catalog.places.map(p => [p.id, p]));
  const start = placesById.get(origin.placeId)?.routingPoint;
  const end = placesById.get(destination.placeId)?.routingPoint;
  if (!start || !end) throw new ApiError("NO_ROUTABLE_POINT", "Choose a starting point and destination from the campus catalog.");
  return { origin: start, destination: end, placesById };
}

export async function fetchComparison(
  input: { requestId: string; origin: Endpoint; destination: Endpoint; prefs: SeatingPrefs },
  signal?: AbortSignal, sources: RouteSources = {},
): Promise<Comparison> {
  return withCampusFallback(async () => {
    const json = await post({ action: "compare", regionId: REGION_ID, ...input }, signal);
    const parsed = z.object({ ok: z.literal(true), comparison: comparisonSchema }).safeParse(json);
    if (!parsed.success) throw new ApiError("SOURCE_UNAVAILABLE", "The route service sent an unexpected response.");
    return parsed.data.comparison;
  }, () => {
    const catalog = sources.catalog ?? bundledCatalog();
    return compareRoutes({
      ...endpoints(input.origin, input.destination, catalog), requestId: input.requestId,
      places: catalog.places, catalogFetchedAt: catalog.fetchedAt,
      prefs: input.prefs, route: routeCampusPaths, signal,
    });
  }, sources, signal);
}

export async function fetchReturn(
  input: { requestId: string; origin: Endpoint; destination: Endpoint; stopPlaceIds: readonly string[] },
  signal?: AbortSignal, sources: RouteSources = {},
): Promise<CandidateRoute> {
  return withCampusFallback(async () => {
    const json = await post({ action: "return", regionId: REGION_ID, ...input }, signal);
    const parsed = z.object({ ok: z.literal(true), route: candidateRouteSchema }).safeParse(json);
    if (!parsed.success) throw new ApiError("SOURCE_UNAVAILABLE", "The route service sent an unexpected response.");
    return parsed.data.route;
  }, () => routeReturn({
    ...endpoints(input.origin, input.destination, sources.catalog ?? bundledCatalog()),
    outwardStopPlaceIds: input.stopPlaceIds, route: routeCampusPaths, signal,
  }), sources, signal);
}

export function newRequestId() {
  return `${Date.now().toString(36)}-${Math.random().toString(36).slice(2, 10)}`;
}
