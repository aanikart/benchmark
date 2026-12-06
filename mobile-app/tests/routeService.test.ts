/** @jest-environment node */
import { createOutingService } from "../server/outingService";
import { makeOrsRoute } from "../shared/orsClient";
import { handleOutingRequest } from "../shared/handler";
import type { Catalog } from "../shared/contracts";
import { FETCHED, NOW, orsResponse, place, prefs, routed } from "./fixtures";

// Synthetic provider responses only; real-provider verification is a separate smoke test.
const points = [[-122.17, 37.427], [-122.168, 37.427]] as const;
const catalog: Catalog = { regionId: "stanford", queryVersion: 2, fetchedAt: FETCHED,
  osmBase: null, origin: "recorded", complete: true, places: [], areas: [] };
const comparison = { action: "compare", regionId: "stanford", requestId: "test-request-01",
  origin: { coordinate: points[0] }, destination: { coordinate: points[1] }, prefs: prefs() };
const request = (body: unknown) => new Request("http://localhost/outing-api", {
  method: "POST", body: JSON.stringify(body), headers: { "Content-Type": "application/json" },
});
const successfulFetch = () => jest.fn(async (_url: unknown, init?: RequestInit) => {
  const coordinates = JSON.parse(init!.body as string).coordinates;
  return Response.json(orsResponse({ coordinates, wayPoints: coordinates.map((_: unknown, i: number) => i), legs: [200] }));
});

test("places respond without credentials and never wait for Overpass", async () => {
  const provider = jest.fn(() => new Promise<Response>(() => {}));
  const service = createOutingService({ catalog, fetch: provider });
  const res = await service.handle(request({ action: "places", regionId: "stanford" }));
  expect(res.status).toBe(200);
  expect(await res.json()).toMatchObject({ routingAvailable: false, catalog: { fetchedAt: FETCHED } });
  const route = await service.handle(request(comparison));
  expect(route.status).toBe(503);
  expect(await route.json()).toMatchObject({ error: { code: "SERVICE_NOT_CONFIGURED" } });
  expect(provider).toHaveBeenCalledTimes(1); // Only the background catalog refresh.
});

test("malformed and oversized requests are rejected before calling a provider", async () => {
  const provider = jest.fn();
  const service = createOutingService({ catalog, apiKey: "synthetic", fetch: provider });
  expect((await service.handle(request({ action: "compare" }))).status).toBe(400);
  expect((await service.handle(request({ text: "x".repeat(17_000) }))).status).toBe(413);
  expect(provider).not.toHaveBeenCalled();
});

test("route reuse eliminates provider calls and preserves the actual data timestamp", async () => {
  let time = NOW.getTime();
  const provider = successfulFetch();
  const charged = jest.fn();
  const route = makeOrsRoute({ apiKey: "synthetic", fetch: provider, now: () => new Date(time), onCall: charged, cacheTtlMs: 1000 });
  const first = await route(points);
  time += 500;
  expect(await route(points)).toEqual(first);
  expect(provider).toHaveBeenCalledTimes(1);
  expect(charged).toHaveBeenCalledTimes(1);
  time += 501;
  expect((await route(points)).fetchedAt).not.toBe(first.fetchedAt);
  expect(provider).toHaveBeenCalledTimes(2);
});

test("cache is bounded and distinguishes direction and precise endpoints", async () => {
  const provider = successfulFetch();
  const route = makeOrsRoute({ apiKey: "synthetic", fetch: provider, cacheMaxEntries: 2 });
  await route(points);
  await route([points[1], points[0]]);
  await route([points[0], [-122.168001, 37.427]]);
  await route(points); // First entry was evicted.
  expect(provider).toHaveBeenCalledTimes(4);
});

test("provider outages and malformed routes are not cached; authentication is not a bad endpoint", async () => {
  const provider = successfulFetch()
    .mockResolvedValueOnce(new Response("<html>Unavailable</html>", { status: 503 }))
    .mockResolvedValueOnce(new Response("Invalid key", { status: 403 }))
    .mockResolvedValueOnce(Response.json({ unexpected: true }));
  const route = makeOrsRoute({ apiKey: "synthetic", fetch: provider });
  await expect(route(points)).rejects.toMatchObject({ code: "SOURCE_UNAVAILABLE" });
  await expect(route(points)).rejects.toMatchObject({ code: "SERVICE_NOT_CONFIGURED" });
  await expect(route(points)).rejects.toMatchObject({ code: "MALFORMED_ROUTE" });
  await expect(route(points)).resolves.toMatchObject({ totalMetres: 200 });
  expect(provider).toHaveBeenCalledTimes(4);
});

test.each(["5", new Date(NOW.getTime() + 5000).toUTCString()])("provider Retry-After %s prevents repeated quota requests", async (retry) => {
  let time = NOW.getTime();
  const provider = successfulFetch().mockResolvedValueOnce(new Response(null, { status: 429, headers: { "Retry-After": retry } }));
  const route = makeOrsRoute({ apiKey: "synthetic", fetch: provider, now: () => new Date(time) });
  await expect(route(points)).rejects.toMatchObject({ code: "RATE_LIMITED", retryAfterSeconds: 5 });
  await expect(route(points)).rejects.toMatchObject({ code: "RATE_LIMITED" });
  expect(provider).toHaveBeenCalledTimes(1);
  time += 5001;
  await expect(route(points)).resolves.toMatchObject({ totalMetres: 200 });
});

test("a cancelled request cannot reuse a cached route", async () => {
  const provider = successfulFetch();
  const route = makeOrsRoute({ apiKey: "synthetic", fetch: provider });
  await route(points);
  const controller = new AbortController();
  controller.abort();
  await expect(route(points, controller.signal)).rejects.toMatchObject({ name: "AbortError" });
  expect(provider).toHaveBeenCalledTimes(1);
});

test("request cancellation reaches the provider, including the comparison deadline signal", async () => {
  const controller = new AbortController();
  let providerSignal: AbortSignal | undefined;
  const route = jest.fn(async (_coords, signal?: AbortSignal) => {
    providerSignal = signal;
    controller.abort();
    return routed([200]);
  });
  await handleOutingRequest(comparison, { getCatalog: async () => catalog, route, signal: controller.signal });
  expect(providerSignal?.aborted).toBe(true);
  expect(providerSignal).not.toBe(controller.signal); // Composed with the 25 s deadline.
});

test("server quotas persist across requests, include returns, and recover after the window", async () => {
  let time = NOW.getTime();
  const provider = successfulFetch();
  const service = createOutingService({ catalog: { ...catalog, origin: "live", fetchedAt: NOW.toISOString() },
    apiKey: "synthetic", fetch: provider, now: () => time });
  const returning = { action: "return", regionId: "stanford", requestId: "return-test-01",
    origin: comparison.origin, destination: comparison.destination, stopPlaceIds: [] };
  for (let i = 0; i < 20; i++) expect((await service.handle(request(returning))).status).toBe(200);
  const limited = await service.handle(request(returning));
  expect(limited.status).toBe(429);
  expect(limited.headers.get("Retry-After")).toBe("300");
  expect(provider).toHaveBeenCalledTimes(1);
  time += 300_001;
  expect((await service.handle(request(returning))).status).toBe(200);
});

test("comparison deadline aborts an active candidate and returns the valid direct route as incomplete", async () => {
  const deadline = new AbortController();
  const timeout = jest.spyOn(AbortSignal, "timeout").mockReturnValue(deadline.signal);
  let calls = 0;
  try {
    const out = await handleOutingRequest(comparison, {
      getCatalog: async () => ({ ...catalog, places: [place({ id: "node/1", displayCoordinate: [-122.1695, 37.427] })] }),
      route: async (_coords, signal) => {
        if (++calls === 1) return routed([200], { coordinates: points, requested: points, snapped: points });
        return new Promise((_resolve, reject) => {
          signal!.addEventListener("abort", () => reject(new Error("deadline exceeded")), { once: true });
          deadline.abort();
        });
      },
    });
    expect(timeout).toHaveBeenCalledWith(25_000);
    expect(calls).toBe(2);
    expect(out).toMatchObject({ ok: true, comparison: {
      searchComplete: false, alternativeReason: "SEARCH_INCOMPLETE", direct: { route: { totalMetres: 200 } },
    } });
  } finally { timeout.mockRestore(); }
});
