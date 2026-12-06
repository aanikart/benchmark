import { Platform } from "react-native";
import { fetchPlaces } from "../src/services/outingApi";

jest.mock("react-native", () => ({ Platform: { OS: "web" } }));
jest.mock("expo-constants", () => ({ __esModule: true, default: { expoConfig: { hostUri: "192.168.1.5:8081" } } }));

const originalWindow = Object.getOwnPropertyDescriptor(globalThis, "window");
const originalDev = Object.getOwnPropertyDescriptor(globalThis, "__DEV__");
const originalOverride = process.env.EXPO_PUBLIC_OUTING_API_URL;
beforeEach(() => {
  delete process.env.EXPO_PUBLIC_OUTING_API_URL;
  Object.defineProperty(globalThis, "__DEV__", { configurable: true, value: false });
  jest.spyOn(global, "fetch").mockResolvedValue({ ok: false, status: 503,
    json: async () => ({ ok: false, error: { code: "SERVICE_NOT_CONFIGURED", message: "Synthetic service unavailable" } }),
  } as Response);
});
afterEach(() => {
  if (originalWindow) Object.defineProperty(globalThis, "window", originalWindow); else Reflect.deleteProperty(globalThis, "window");
  if (originalDev) Object.defineProperty(globalThis, "__DEV__", originalDev); else Reflect.deleteProperty(globalThis, "__DEV__");
  if (originalOverride === undefined) delete process.env.EXPO_PUBLIC_OUTING_API_URL; else process.env.EXPO_PUBLIC_OUTING_API_URL = originalOverride;
  jest.restoreAllMocks();
});

test.each(["http://localhost:8094", "http://192.168.1.6:8082", "https://benchmark.example.test"])("web requests use browser origin %s even outside development", async origin => {
  Object.defineProperty(globalThis, "window", { configurable: true, value: { location: { origin } } });
  expect(Platform.OS).toBe("web");
  const result = await fetchPlaces();
  expect(global.fetch).toHaveBeenCalledTimes(1);
  expect(global.fetch).toHaveBeenCalledWith(`${origin}/outing-api`, expect.objectContaining({ method: "POST", body: JSON.stringify({ action: "places", regionId: "stanford" }) }));
  expect(result.serviceIssue).toBe("Synthetic service unavailable");
  expect(result.catalog.places.length).toBeGreaterThan(0);
});

test("explicit deployment URL overrides browser origin", async () => {
  Object.defineProperty(globalThis, "window", { configurable: true, value: { location: { origin: "http://localhost:8094" } } });
  process.env.EXPO_PUBLIC_OUTING_API_URL = "https://api.example.test/outing-api";
  await fetchPlaces();
  expect(global.fetch).toHaveBeenCalledWith("https://api.example.test/outing-api", expect.anything());
});
