import recorded from "../../data/recorded/overpass-stanford.json";
import { normalizeOverpass } from "../../shared/normalizeOverpass";
import { QUERY_VERSION } from "../../shared/region";
import { createOutingService } from "../../server/outingService";

// +api modules execute on the Expo server and are excluded from native client bundles.
// Expo re-evaluates API modules per request in development. A module-level singleton
// alone loses both caches and budgets. Keep one process-wide instance, replacing it
// when credentials change. Restart Expo after changing server implementation code.
const state = globalThis as typeof globalThis & {
  __benchmarkOutingV1?: { apiKey: string | undefined; service: ReturnType<typeof createOutingService> };
};
function createService() {
  return createOutingService({
    apiKey: process.env.ORS_API_KEY,
    fetch,
    catalog: normalizeOverpass(recorded.response, {
      regionId: recorded.provenance.regionId,
      queryVersion: QUERY_VERSION,
      fetchedAt: recorded.provenance.recordedAt,
      origin: "recorded",
      now: new Date(),
    }),
    log: (entry) => console.info(JSON.stringify({ service: "outing-api", ...entry })),
  });
}
if (!state.__benchmarkOutingV1 || state.__benchmarkOutingV1.apiKey !== process.env.ORS_API_KEY) {
  state.__benchmarkOutingV1 = { apiKey: process.env.ORS_API_KEY, service: createService() };
}
const service = state.__benchmarkOutingV1.service;

export function GET(request: Request) { return service.handle(request); }
export function POST(request: Request) { return service.handle(request); }
