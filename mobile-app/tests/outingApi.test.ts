import Constants from "expo-constants";
import { fetchPlaces, resolveApiUrl } from "../src/services/outingApi";

jest.mock("expo-constants", () => ({ __esModule: true, default: { expoConfig: { hostUri: "192.168.1.5:8081" } } }));

afterEach(() => { jest.restoreAllMocks(); jest.useRealTimers(); });

test.each([
  ["192.168.1.5:8081", "http://192.168.1.5:8081/outing-api"],
  ["[::1]:8082", "http://[::1]:8082/outing-api"],
  ["abc.exp.direct", "https://abc.exp.direct/outing-api"],
  ["https://abc.exp.direct", "https://abc.exp.direct/outing-api"],
  ["exp://192.168.1.5:8081", "http://192.168.1.5:8081/outing-api"],
  ["exps://abc.exp.direct", "https://abc.exp.direct/outing-api"],
])("API shares the Expo connection for %s", (host, expected) => {
  expect(resolveApiUrl(undefined, host, true)).toBe(expected);
});

test("release builds require an explicit server URL", () => {
  expect(resolveApiUrl(undefined, "localhost:8081", false)).toBeNull();
  expect(resolveApiUrl("https://api.example.com/outing-api", undefined, false)).toBe("https://api.example.com/outing-api");
});

test("an already cancelled catalog request does not fetch or cache an offline fallback", async () => {
  const fetcher = jest.spyOn(global, "fetch");
  const controller = new AbortController();
  controller.abort();
  await expect(fetchPlaces(controller.signal)).rejects.toMatchObject({ name: "AbortError" });
  expect(fetcher).not.toHaveBeenCalled();
});

test("catalog requests use Metro's port and distinguish missing credentials from disconnection", async () => {
  const fetcher = jest.spyOn(global, "fetch").mockResolvedValue({
    ok: false, status: 503,
    json: async () => ({ ok: false, error: { code: "SERVICE_NOT_CONFIGURED", message: "Walking routes are not configured yet." } }),
  } as Response);
  const result = await fetchPlaces();
  expect(Constants.expoConfig?.hostUri).toBe("192.168.1.5:8081");
  expect(fetcher).toHaveBeenCalledWith("http://192.168.1.5:8081/outing-api", expect.anything());
  expect(result.serviceIssue).toBe("Walking routes are not configured yet.");
  expect(result.catalog.places.length).toBeGreaterThan(0);
});

test("a stalled catalog lookup falls back in five seconds", async () => {
  jest.useFakeTimers();
  jest.spyOn(global, "fetch").mockImplementation((_url, init) => new Promise((_resolve, reject) => {
    init?.signal?.addEventListener("abort", () => reject(new Error("aborted")));
  }));
  const pending = fetchPlaces();
  await jest.advanceTimersByTimeAsync(5000);
  expect((await pending).serviceIssue).toContain("Couldn't reach");
});

test("HTTP errors cannot be accepted as a successful catalog", async () => {
  jest.spyOn(global, "fetch").mockResolvedValue({ ok: false, status: 502, json: async () => { throw new Error("HTML"); } } as unknown as Response);
  expect((await fetchPlaces()).serviceIssue).toContain("temporarily unavailable");
});
