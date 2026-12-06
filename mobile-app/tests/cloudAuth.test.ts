import { authenticate, validateCredentials } from "../src/services/cloud/auth";

const mockSignIn = jest.fn();
const mockSignUp = jest.fn();
let mockConfigured = true;
jest.mock("../src/services/cloud/client", () => ({
  cloudClient: () =>
    mockConfigured
      ? { auth: { signInWithPassword: mockSignIn, signUp: mockSignUp } }
      : null,
}));
beforeEach(() => {
  mockConfigured = true;
  mockSignIn.mockReset().mockResolvedValue({ error: null });
  mockSignUp
    .mockReset()
    .mockResolvedValue({ data: { session: null }, error: null });
});

test("invalid input cannot reach sign-in or send a signup email", async () => {
  await expect(authenticate("not-an-email", "password1", true)).rejects.toThrow(
    "valid email",
  );
  await expect(
    authenticate("walk@example.test", "short", true),
  ).rejects.toThrow("8 characters");
  await expect(authenticate("walk@example.test", "")).rejects.toThrow(
    "password",
  );
  expect(mockSignIn).not.toHaveBeenCalled();
  expect(mockSignUp).not.toHaveBeenCalled();
});
test("input trims email but preserves password exactly", () => {
  expect(validateCredentials(" walk@example.test ", " pass word ")).toEqual({
    email: "walk@example.test",
    password: " pass word ",
  });
});
test("sign-in never registers an account or uploads data", async () => {
  await expect(
    authenticate("walk@example.test", "password1"),
  ).resolves.toContain("Choose a note");
  expect(mockSignIn).toHaveBeenCalledWith({
    email: "walk@example.test",
    password: "password1",
  });
  expect(mockSignUp).not.toHaveBeenCalled();
});
test("explicit signup explains confirmation and supports immediately confirmed sessions", async () => {
  await expect(
    authenticate("walk@example.test", "password1", true),
  ).resolves.toContain("Check your email");
  mockSignUp.mockResolvedValue({
    data: { session: { user: {} } },
    error: null,
  });
  await expect(
    authenticate("walk@example.test", "password1", true),
  ).resolves.toContain("Account ready");
  expect(mockSignIn).not.toHaveBeenCalled();
});
test("authentication errors are actionable without exposing provider internals", async () => {
  mockSignIn.mockResolvedValue({
    error: { message: "private provider details" },
  });
  await expect(authenticate("walk@example.test", "password1")).rejects.toThrow(
    "email confirmation",
  );
  mockSignUp.mockResolvedValue({
    data: {},
    error: { message: "private provider details" },
  });
  await expect(
    authenticate("walk@example.test", "password1", true),
  ).rejects.toThrow("Could not create");
});
test("an unconfigured build keeps auth optional", async () => {
  mockConfigured = false;
  await expect(authenticate("walk@example.test", "password1")).rejects.toThrow(
    "journal still works",
  );
  expect(mockSignIn).not.toHaveBeenCalled();
});
