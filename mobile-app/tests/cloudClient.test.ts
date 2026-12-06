const mockGetSession = jest.fn();
const mockRpc = jest.fn();
const mockFrom = jest.fn();
jest.mock("react-native-url-polyfill/auto", () => ({}));
jest.mock("@react-native-async-storage/async-storage", () => ({}));
jest.mock("@supabase/supabase-js", () => ({
  createClient: () => ({
    auth: { getSession: mockGetSession },
    rpc: mockRpc,
    from: mockFrom,
  }),
}));
const owner = "aaaaaaaa-aaaa-4aaa-8aaa-aaaaaaaaaaaa";
const pending = {
  id: "11111111-1111-4111-8111-111111111111",
  mutationId: "22222222-2222-4222-8222-222222222222",
  localMutationId: "22222222-2222-4222-8222-222222222222",
  expectedVersion: 0,
  payload: null,
  deleted: true,
};
let transport: typeof import("../src/services/cloud/client").transportFor;
function query(data: unknown, error: unknown = null) {
  const q = {
    select: jest.fn(),
    eq: jest.fn(),
    order: jest.fn(),
    range: jest.fn(),
    setHeader: jest.fn(),
    abortSignal: jest.fn().mockResolvedValue({ data, error }),
  };
  for (const method of ["select", "eq", "order", "range", "setHeader"] as const)
    q[method].mockReturnValue(q);
  return q;
}
beforeEach(() => {
  jest.resetModules();
  process.env.EXPO_PUBLIC_SUPABASE_URL = "https://synthetic.example.test";
  process.env.EXPO_PUBLIC_SUPABASE_PUBLISHABLE_KEY = "synthetic-public-key";
  transport = require("../src/services/cloud/client").transportFor;
  mockGetSession.mockReset().mockResolvedValue({
    data: {
      session: { user: { id: owner }, access_token: "owner-A-test-token" },
    },
  });
  mockRpc.mockReset();
  mockFrom.mockReset();
});
test("each mutation pins authorization to the owner-checked session token", async () => {
  const q = query({ status: "applied", version: 1 });
  mockRpc.mockReturnValue(q);
  await expect(transport(owner).push(pending)).resolves.toEqual({
    status: "applied",
    version: 1,
  });
  expect(q.setHeader).toHaveBeenCalledWith(
    "Authorization",
    "Bearer owner-A-test-token",
  );
});
test("an account change refuses pending work before making a request", async () => {
  mockGetSession.mockResolvedValue({
    data: {
      session: {
        user: { id: "bbbbbbbb-bbbb-4bbb-8bbb-bbbbbbbbbbbb" },
        access_token: "other",
      },
    },
  });
  await expect(transport(owner).push(pending)).rejects.toThrow(
    "Account changed",
  );
  expect(mockRpc).not.toHaveBeenCalled();
});
test("malformed remote records fail explicitly rather than looking like an empty backup", async () => {
  mockFrom.mockReturnValue(query([{ id: "broken" }]));
  await expect(transport(owner).pull()).rejects.toThrow("not treated as empty");
});
test("missing schema has a setup error and does not return an empty backup", async () => {
  mockFrom.mockReturnValue(query(null, { code: "PGRST205" }));
  await expect(transport(owner).pull()).rejects.toThrow("isn’t ready");
});

test("invalid configuration remains optional instead of crashing account rendering", () => {
  jest.resetModules();
  process.env.EXPO_PUBLIC_SUPABASE_URL = "not-a-url";
  const client = require("../src/services/cloud/client");
  expect(client.cloudConfigured()).toBe(false);
  expect(client.cloudClient()).toBeNull();
});
