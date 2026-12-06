/** @jest-environment node */
import { createVoiceService } from "../server/voiceService";
import { MAX_VOICE_BYTES, quickQuestion } from "../shared/walkGuide";

const url = "http://localhost/voice-api";
const clip = (bytes = 24_000, type = "application/octet-stream") =>
  new Request(url, { method: "POST", headers: { "Content-Type": type }, body: new Uint8Array(bytes) });

test("availability does not contact OpenAI or disclose credentials", async () => {
  const interpret = jest.fn();
  for (const key of ["test-key", undefined]) {
    const service = createVoiceService(key, interpret);
    const response = await service(new Request(url));
    expect(await response.json()).toEqual({ available: !!key });
    expect(response.headers.get("cache-control")).toBe("no-store");
  }
  expect((await createVoiceService(undefined, interpret)(clip())).status).toBe(503);
  expect(interpret).not.toHaveBeenCalled();
});

test("short, incomplete, oversized and non-audio requests do not trigger inference", async () => {
  const interpret = jest.fn();
  const handle = createVoiceService("test", interpret);
  for (const [request, status] of [
    [clip(100), 400], [clip(24_001), 400], [clip(MAX_VOICE_BYTES + 2), 413], [clip(24_000, "text/plain"), 415],
  ] as const) expect((await handle(request)).status).toBe(status);
  expect(interpret).not.toHaveBeenCalled();
});

test("bounded requests return only a validated lookup and failures free the concurrency slot", async () => {
  const intent = quickQuestion("compare_routes");
  let finish!: () => void;
  const first = new Promise<typeof intent>(resolve => { finish = () => resolve(intent); });
  const interpret = jest.fn().mockImplementation(() => first);
  const handle = createVoiceService("test", interpret);
  const pending = [handle(clip()), handle(clip()), handle(clip())];
  await new Promise(resolve => setTimeout(resolve, 0));
  expect((await handle(clip())).status).toBe(429);
  finish();
  for (const res of await Promise.all(pending)) expect(await res.json()).toEqual({ intent });
  interpret.mockRejectedValueOnce(new Error("private provider detail"));
  const error = await handle(clip());
  expect(error.status).toBe(503);
  expect(await error.text()).not.toContain("private");
  expect((await handle(clip())).status).toBe(200);
});
