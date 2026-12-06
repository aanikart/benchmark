/** @jest-environment node */

test("Expo module re-evaluation preserves the service cache and credential rotation replaces it", async () => {
  const original = process.env.ORS_API_KEY;
  const state = globalThis as typeof globalThis & { __benchmarkOutingV1?: unknown };
  const provider = jest.spyOn(global, "fetch").mockImplementation(() => new Promise<Response>(() => {}));
  const log = jest.spyOn(console, "info").mockImplementation(() => {});
  delete state.__benchmarkOutingV1;
  process.env.ORS_API_KEY = "synthetic-first-key";
  const load = () => {
    let api: typeof import("../src/app/outing-api+api");
    jest.isolateModules(() => { api = require("../src/app/outing-api+api"); });
    return api!;
  };
  const req = () => new Request("http://localhost/outing-api", {
    method: "POST", body: JSON.stringify({ action: "places", regionId: "stanford" }),
  });
  try {
    expect((await load().POST(req())).status).toBe(200);
    const first = state.__benchmarkOutingV1;
    expect((await load().POST(req())).status).toBe(200);
    expect(state.__benchmarkOutingV1).toBe(first);
    expect(provider).toHaveBeenCalledTimes(1);
    process.env.ORS_API_KEY = "synthetic-rotated-key";
    expect((await load().POST(req())).status).toBe(200);
    expect(state.__benchmarkOutingV1).not.toBe(first);
    expect(provider).toHaveBeenCalledTimes(2);
  } finally {
    if (original === undefined) delete process.env.ORS_API_KEY;
    else process.env.ORS_API_KEY = original;
    delete state.__benchmarkOutingV1;
    provider.mockRestore();
    log.mockRestore();
  }
});
