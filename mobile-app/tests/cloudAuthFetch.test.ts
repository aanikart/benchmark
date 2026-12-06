import { authDeadlineFetch } from "../src/services/cloud/authFetch";

const originalFetch = global.fetch;
beforeEach(() => jest.useFakeTimers());
afterEach(() => {
  global.fetch = originalFetch;
  jest.useRealTimers();
});
function waitForAbort() {
  const request = jest.fn(
    (_input, init) =>
      new Promise<Response>((_resolve, reject) => {
        if (init.signal.aborted) reject(new Error("aborted"));
        else
          init.signal.addEventListener("abort", () =>
            reject(new Error("aborted")),
          );
      }),
  );
  global.fetch = request as typeof fetch;
  return request;
}
test("an unresponsive auth endpoint is aborted after fifteen seconds", async () => {
  const request = waitForAbort();
  const outcome = expect(
    authDeadlineFetch("https://synthetic.example.test/auth/v1/token", {
      method: "POST",
    }),
  ).rejects.toThrow("aborted");
  await jest.advanceTimersByTimeAsync(15000);
  await outcome;
  expect(request.mock.calls[0][1].signal.aborted).toBe(true);
  expect(jest.getTimerCount()).toBe(0);
});
test("caller cancellation is preserved and clears the auth timer", async () => {
  waitForAbort();
  const controller = new AbortController();
  const outcome = expect(
    authDeadlineFetch("https://synthetic.example.test/auth/v1/signup", {
      signal: controller.signal,
    }),
  ).rejects.toThrow("aborted");
  controller.abort();
  await outcome;
  expect(jest.getTimerCount()).toBe(0);
});
test("successful auth and non-auth requests do not leave a timer behind", async () => {
  const response = {} as Response;
  global.fetch = jest.fn().mockResolvedValue(response);
  await expect(
    authDeadlineFetch("https://synthetic.example.test/auth/v1/user"),
  ).resolves.toBe(response);
  expect(jest.getTimerCount()).toBe(0);
  const init = { method: "POST" };
  await authDeadlineFetch(
    "https://synthetic.example.test/rest/v1/rpc/test",
    init,
  );
  expect(global.fetch).toHaveBeenLastCalledWith(
    "https://synthetic.example.test/rest/v1/rpc/test",
    init,
  );
  expect(jest.getTimerCount()).toBe(0);
});
