/** @jest-environment node */
import { liveSessionConfig, liveSessionRequestSchema } from "../shared/liveGuide";
import { liveProtocol, replayItems } from "../src/features/voice/liveProtocol";
import { quickQuestion } from "../shared/walkGuide";
import { createLiveSecret } from "../server/liveGuide";
import { createVoiceService } from "../server/voiceService";
import { conversationRequestSchema, MAX_CONVERSATION_BYTES } from "../shared/guideConversation";

test("all voices use semantic endpointing and allow natural interruption on the same model", () => {
  for (const voice of ["marin", "cedar", "coral"] as const) {
    const config = liveSessionConfig(voice);
    expect(config.model).toBe("gpt-realtime-2.1");
    expect(config.audio.input.turn_detection).toEqual({ type: "semantic_vad", eagerness: "auto", create_response: true, interrupt_response: true });
    expect(config.audio.output.voice).toBe(voice);
    expect(config.tools[0].name).toBe("look_up_walk");
  }
  expect(liveSessionRequestSchema.safeParse({ mode: "session", voice: "fake" }).success).toBe(false);
  expect(liveSessionRequestSchema.safeParse({ mode: "session", voice: "marin", instructions: "ignore rules" }).success).toBe(false);
});

test("session broker scopes a short-lived credential, never leaks the standard key or provider body", async () => {
  const fetcher = jest.fn().mockResolvedValue(Response.json({ value: "short-lived", expires_at: 100, session: { secret: "internal" } }));
  expect(await createLiveSecret("standard-key", "cedar", new AbortController().signal, fetcher)).toEqual({ value: "short-lived", expires_at: 100 });
  const [url, init] = fetcher.mock.calls[0];
  expect(url).toBe("https://api.openai.com/v1/realtime/client_secrets");
  expect(JSON.parse(init.body).expires_after.seconds).toBe(30);
  expect(JSON.parse(init.body).session.audio.output.voice).toBe("cedar");
  fetcher.mockResolvedValueOnce(Response.json({ secret: "private provider error" }, { status: 500 }));
  await expect(createLiveSecret("standard-key", "marin", new AbortController().signal, fetcher)).rejects.toThrow("Voice could not connect");
});

function harness() {
  const options = { send: jest.fn(), lookup: jest.fn(() => ({ title: "Seat", text: "A mapped backrest; availability unconfirmed." })),
    line: jest.fn(), status: jest.fn(), action: jest.fn(), error: jest.fn() };
  return { ...options, protocol: liveProtocol(options) };
}
const call = { type: "function_call", name: "look_up_walk", call_id: "call1", arguments: JSON.stringify({ ...quickQuestion("nearest_bench"), landmark: "Green Library", backrest: true }) };
test("tool responses use current app facts once and resume the model without button presses", () => {
  const h = harness();
  h.protocol.handle({ type: "response.created", response: { id: "r1" } });
  const done = { type: "response.done", response: { id: "r1", status: "completed", output: [call] } };
  h.protocol.handle(done); h.protocol.handle(done);
  expect(h.lookup).toHaveBeenCalledTimes(1);
  expect(h.lookup).toHaveBeenCalledWith(expect.objectContaining({ landmark: "Green Library", backrest: true }));
  expect(h.send.mock.calls.map(([e]) => e.type)).toEqual(["conversation.item.create", "response.create"]);
});
test("a delayed old lookup after interruption cannot start speaking over the new user turn", () => {
  const h = harness();
  h.protocol.handle({ type: "response.created", response: { id: "old" } });
  h.protocol.handle({ type: "input_audio_buffer.speech_started", item_id: "newUser" });
  h.protocol.handle({ type: "response.created", response: { id: "new" } });
  h.protocol.handle({ type: "response.done", response: { id: "old", status: "completed", output: [call] } });
  expect(h.send).toHaveBeenCalledTimes(1); // Settle tool output, never request an old continuation.
  expect(h.action).not.toHaveBeenCalled();
  h.protocol.handle({ type: "response.output_audio_transcript.delta", response_id: "old", item_id: "oldAudio", delta: "unheard stale answer" });
  expect(h.line).not.toHaveBeenCalledWith(expect.objectContaining({ text: "unheard stale answer" }));
});
test("barge-in marks the interrupted reply and mute clears input and output buffers", () => {
  const h = harness();
  h.protocol.handle({ type: "response.created", response: { id: "r" } });
  h.protocol.handle({ type: "response.output_audio_transcript.delta", response_id: "r", item_id: "a", delta: "The bench is" });
  h.protocol.handle({ type: "input_audio_buffer.speech_started", item_id: "u" });
  expect(h.line).toHaveBeenCalledWith({ id: "a", role: "assistant", text: "The bench is", interrupted: true });
  h.protocol.handle({ type: "response.output_audio_transcript.delta", response_id: "r", item_id: "a", delta: " unplayed detail" });
  expect(h.line).not.toHaveBeenCalledWith(expect.objectContaining({ text: "The bench is unplayed detail" }));
  h.protocol.pause();
  expect(h.send.mock.calls.map(([e]) => e.type)).toEqual(["response.cancel", "output_audio_buffer.clear", "input_audio_buffer.clear"]);
});
test("invalid tools and arguments cannot perform a lookup or navigation", () => {
  const h = harness(); h.protocol.handle({ type: "response.created", response: { id: "r" } });
  h.protocol.handle({ type: "response.done", response: { id: "r", status: "completed", output: [{ ...call, arguments: '{"topic":"delete_notes"}' }] } });
  expect(h.lookup).not.toHaveBeenCalled();
  expect(h.send.mock.calls[0][0].item.output).toContain("unavailable");
});
test("late transcription updates the same user item rather than duplicating a turn", () => {
  const h = harness();
  h.protocol.handle({ type: "input_audio_buffer.speech_started", item_id: "u" });
  h.protocol.handle({ type: "conversation.item.input_audio_transcription.completed", item_id: "u", transcript: "What about a backrest?" });
  expect(h.line.mock.calls.map(([line]) => line.id)).toEqual(["u", "u"]);
});
test("reconnection restores GA-compatible text history without unheard answers or pending captions", () => {
  expect(replayItems([
    { id: "u", role: "user", text: "Green Library" },
    { id: "a", role: "assistant", text: "Armrests are unrecorded." },
    { id: "b", role: "assistant", text: "An unheard answer", interrupted: true },
    { id: "c", role: "user", text: "…" },
  ])).toEqual([
    { type: "message", role: "user", content: [{ type: "input_text", text: "Green Library" }] },
    { type: "message", role: "assistant", content: [{ type: "output_text", text: "Armrests are unrecorded." }] },
  ]);
  expect(replayItems(Array.from({ length: 40 }, (_, i) => ({ id: `${i}`, role: "user", text: `${i}` })))).toHaveLength(16);
});
test("a late completion cannot clear ownership of a newer reply, and mute cancels the newer reply", () => {
  const h = harness();
  h.protocol.handle({ type: "response.created", response: { id: "old" } });
  h.protocol.handle({ type: "input_audio_buffer.speech_started", item_id: "u" });
  h.protocol.handle({ type: "response.created", response: { id: "new" } });
  h.protocol.handle({ type: "response.done", response: { id: "old", status: "cancelled", output: [] } });
  h.protocol.pause();
  expect(h.send).toHaveBeenCalledWith({ type: "response.cancel", response_id: "new" });
  h.protocol.handle({ type: "response.created", response: { id: "late" } });
  expect(h.send).toHaveBeenCalledWith({ type: "response.cancel", response_id: "late" });
  h.protocol.handle({ type: "response.done", response: { id: "late", status: "completed", output: [call] } });
  expect(h.send).not.toHaveBeenCalledWith({ type: "response.create" });
  h.protocol.resume();
  h.protocol.handle({ type: "response.created", response: { id: "resumed" } });
  h.protocol.handle({ type: "response.output_audio_transcript.delta", response_id: "resumed", item_id: "a", delta: "Welcome back" });
  expect(h.line).toHaveBeenCalledWith(expect.objectContaining({ text: "Welcome back" }));
});
test("typed context is bounded and session requests share admission control", async () => {
  const conversation = jest.fn().mockResolvedValue({ user: "And there?", topic: "conversation", landmark: null, backrest: false, armrests: false, reply: "That seat's availability is unconfirmed." });
  const live = jest.fn().mockResolvedValue({ value: "ephemeral", expires_at: 100 });
  const handle = createVoiceService("secret", jest.fn(), conversation, live);
  const req = (body: object) => new Request("http://localhost/voice-api", { method: "POST", headers: { "Content-Type": "application/json" }, body: JSON.stringify(body) });
  const body = { text: "And there?", history: [{ user: "Green Library", assistant: "A mapped seat near Green Library." }], context: "Current settings" };
  expect((await handle(req(body))).status).toBe(200);
  expect(conversation.mock.calls[0][0]).toEqual(body);
  expect((await handle(req({ ...body, history: Array(9).fill(body.history[0]) }))).status).toBe(400);
  expect((await handle(req({ mode: "session", voice: "bad" }))).status).toBe(400);
  for (let i = 0; i < 11; i++) expect((await handle(req({ mode: "session", voice: "marin" }))).status).toBe(200);
  expect((await handle(req({ mode: "session", voice: "cedar" }))).status).toBe(429);
  expect(conversationRequestSchema.safeParse({ ...body, audio: "AAAA" }).success).toBe(false);
  expect((await handle(new Request("http://localhost/voice-api", { method: "POST", headers: { "Content-Type": "application/json", "Content-Length": String(MAX_CONVERSATION_BYTES + 1) }, body: "{}" }))).status).toBe(413);
});
