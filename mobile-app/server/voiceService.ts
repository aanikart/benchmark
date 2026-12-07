import { Buffer } from "node:buffer";
import { guideIntentSchema, guideTopics, MAX_VOICE_BYTES, VOICE_SAMPLE_RATE } from "../shared/walkGuide.ts";
import type { GuideIntent } from "../shared/walkGuide.ts";
import { converse, validConversationAudio } from "./guideConversation.ts";
import { conversationReplySchema, conversationRequestSchema, MAX_CONVERSATION_BYTES, type ConversationRequest } from "../shared/guideConversation.ts";
import { liveSessionRequestSchema } from "../shared/liveGuide.ts";
import { createLiveSecret } from "./liveGuide.ts";
import type { ApiAdmitter } from "./apiAdmission.ts";

const MODEL = "gpt-realtime-2.1";
const TOOL = "look_up_walk";
const instructions = [
  "You hear one short question in Benchmark, a campus bench finder and walking route planner. Call look_up_walk once.",
  "nearest_bench: looking for a nearby mapped bench. Include a named landmark only if actually heard; a reference to my start needs no landmark.",
  "Set backrest or armrests true only when the speaker asks for that bench feature.",
  "compare_routes: which returned walk fits, how far it is, or how long between rests on those routes.",
  "rest_settings: explaining or asking to change the current rest distance or seating settings. Your tool can only show the settings.",
  "unsupported: unclear audio, silence, requests outside those topics, turn-by-turn live navigation, or questions requiring different information.",
  "Do not invent a landmark or answer the question yourself. All route facts and navigation stay in the app.",
].join(" ");

const lookupTool = {
  type: "function", name: TOOL, description: "Show the matching lookup using the app's current map and plan.",
  parameters: {
    type: "object", additionalProperties: false, required: ["topic", "landmark", "backrest", "armrests"],
    properties: {
      topic: { type: "string", enum: guideTopics },
      landmark: { type: ["string", "null"], description: "Named landmark for nearest_bench, or null." },
      backrest: { type: "boolean" }, armrests: { type: "boolean" },
    },
  },
};

export function interpretQuestion(audio: Buffer, apiKey: string, signal: AbortSignal): Promise<GuideIntent> {
  return new Promise((resolve, reject) => {
    if (signal.aborted) return reject(new Error("Cancelled"));
    // Node's WebSocket implements the Realtime subprotocol. The key stays on this server.
    const socket = new WebSocket(`wss://api.openai.com/v1/realtime?model=${MODEL}`, [
      "realtime", `openai-insecure-api-key.${apiKey}`,
    ]);
    let settled = false;
    const finish = (intent?: GuideIntent) => {
      if (settled) return;
      settled = true;
      clearTimeout(deadline);
      signal.removeEventListener("abort", abort);
      socket.close();
      if (intent) resolve(intent);
      else reject(new Error("Voice service did not return a lookup."));
    };
    const abort = () => finish();
    const deadline = setTimeout(abort, 20_000);
    signal.addEventListener("abort", abort, { once: true });
    socket.onerror = socket.onclose = abort;
    socket.onmessage = ({ data }) => {
      if (settled) return;
      try {
        const event = JSON.parse(String(data));
        if (event.type === "session.created") {
          socket.send(JSON.stringify({ type: "session.update", session: {
            type: "realtime", instructions, output_modalities: ["text"], max_output_tokens: 512,
            audio: { input: { format: { type: "audio/pcm", rate: VOICE_SAMPLE_RATE }, turn_detection: null } },
            tools: [lookupTool], tool_choice: { type: "function", name: TOOL },
          } }));
        } else if (event.type === "session.updated") {
          socket.send(JSON.stringify({ type: "conversation.item.create", item: {
            type: "message", role: "user", content: [{ type: "input_audio", audio: audio.toString("base64") }],
          } }));
          socket.send(JSON.stringify({ type: "response.create" }));
        } else if (event.type === "response.done") {
          const item = event.response?.output?.find((entry: { type: string; name?: string }) =>
            entry.type === "function_call" && entry.name === TOOL);
          const intent = item && event.response.status === "completed" && guideIntentSchema.safeParse(JSON.parse(item.arguments));
          finish(intent?.success ? intent.data : undefined);
        } else if (event.type === "error") {
          finish();
        }
      } catch { finish(); }
    };
  });
}

function json(body: object, status = 200, headers: Record<string, string> = {}) {
  return Response.json(body, { status, headers: { "Cache-Control": "no-store", ...headers } });
}

/** Bounded turn/session admission. Only the live branch issues short-lived credentials; no audio is stored. */
export function createVoiceService(
  apiKey?: string,
  interpret = interpretQuestion,
  conversation = converse,
  live = createLiveSecret,
  admit?: ApiAdmitter,
) {
  const recent: number[] = [];
  let active = 0;
  return async function handle(request: Request): Promise<Response> {
    if (request.method === "GET") return json({ available: !!apiKey?.trim() });
    if (request.method !== "POST") return json({ message: "Use POST for a voice question." }, 405);
    if (!apiKey?.trim()) return json({ message: "Voice is not configured. Choose a question below." }, 503);
    const contentType = request.headers.get("content-type")?.split(";")[0];
    const conversational = contentType === "application/json";
    const limit = conversational ? MAX_CONVERSATION_BYTES : MAX_VOICE_BYTES;
    if (!conversational && contentType !== "application/octet-stream") {
      return json({ message: "Expected mono PCM audio." }, 415);
    }
    if (Number(request.headers.get("content-length")) > limit) return json({ message: "Question too long." }, 413);
    const reader = request.body?.getReader();
    if (!reader) return json({ message: "No audio received." }, 400);
    const chunks: Uint8Array[] = [];
    let size = 0;
    try {
      while (true) {
        const chunk = await reader.read();
        if (chunk.done) break;
        size += chunk.value.byteLength;
        if (size > limit) {
          void reader.cancel().catch(() => {});
          return json({ message: "Question too long." }, 413);
        }
        chunks.push(chunk.value);
      }
    } catch { return json({ message: "Could not read the recording." }, 400); }
    finally { reader.releaseLock(); }
    let input: ConversationRequest | undefined;
    let session: ReturnType<typeof liveSessionRequestSchema.parse> | undefined;
    if (conversational) {
      try {
        const body = JSON.parse(Buffer.concat(chunks, size).toString("utf8"));
        if (body?.mode === "session") session = liveSessionRequestSchema.parse(body);
        else {
          input = conversationRequestSchema.parse(body);
          if (input.audio && !validConversationAudio(input.audio)) throw new Error("Invalid audio");
        }
      } catch { return json({ message: "Please send a short message or recording with recent conversation only." }, 400); }
    } else if (size < VOICE_SAMPLE_RATE / 2 || size % 2) return json({ message: "Please record a short question first." }, 400);
    if (request.signal.aborted) return json({ message: "Voice was cancelled." }, 499);
    if (admit) {
      const admission = await admit(request, session ? "voice_session" : "voice_turn");
      if (!admission.allowed) {
        if (admission.code === "AUTH_REQUIRED") {
          return json({
            code: "AUTH_REQUIRED",
            message: "Sign in to your Benchmark account to use online voice.",
          }, 401);
        }
        if (admission.code === "RATE_LIMITED") {
          return json({
            code: "RATE_LIMITED",
            message: "Online voice is temporarily limited. Try again later.",
            retryAfterSeconds: admission.retryAfterSeconds,
          }, 429, admission.retryAfterSeconds
            ? { "Retry-After": String(admission.retryAfterSeconds) }
            : {});
        }
        return json({
          code: "ADMISSION_UNAVAILABLE",
          message: "Voice is temporarily unavailable. Please retry later.",
        }, 503);
      }
    }
    const now = Date.now();
    while (recent.length && recent[0] <= now - 60_000) recent.shift();
    if (active >= 3 || recent.length >= 12) {
      return json({ message: "Voice is busy. Try again in a minute or choose a question below." }, 429);
    }
    active++;
    recent.push(now);
    try {
      if (session) return json(await live(apiKey.trim(), session.voice, request.signal));
      if (input) {
        const reply = conversationReplySchema.parse(await conversation(input, apiKey.trim(), request.signal));
        return json({ reply });
      }
      const intent = await interpret(Buffer.concat(chunks, size), apiKey.trim(), request.signal);
      return json({ intent });
    } catch {
      return json({ message: "Voice could not answer. Try again or choose a question below." }, 503);
    } finally { active--; }
  };
}
