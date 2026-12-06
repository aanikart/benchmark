/** Supabase Auth does not supply a request deadline. Keep optional sign-in from
 * holding the account screen indefinitely when the endpoint never responds.
 * RPC/list requests retain their existing full-operation deadline.
 */
export const authDeadlineFetch: typeof fetch = async (input, init) => {
  const requestUrl =
    typeof input === "string"
      ? input
      : "url" in input
        ? input.url
        : input.toString();
  if (!/\/auth\/v1(?:\/|$)/.test(requestUrl)) return fetch(input, init);
  const controller = new AbortController();
  const upstream =
    init?.signal ??
    (typeof input !== "string" && "signal" in input ? input.signal : null);
  const abort = () => controller.abort();
  if (upstream?.aborted) abort();
  else upstream?.addEventListener("abort", abort, { once: true });
  const timer = setTimeout(abort, 15000);
  try {
    return await fetch(input, { ...init, signal: controller.signal });
  } finally {
    clearTimeout(timer);
    upstream?.removeEventListener("abort", abort);
  }
};
