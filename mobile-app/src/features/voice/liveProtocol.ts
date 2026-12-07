import { liveLookupSchema, type LiveLookup } from "../../../shared/liveGuide";
import type { GuideAnswer } from "./answers";
import { realtimeTextItem } from "../../../shared/guideConversation";

export type LiveLine = { id: string; role: "user" | "assistant"; text: string; interrupted?: boolean };
export type LiveStatus = "listening" | "thinking" | "speaking";
export type LiveEvent = { type: string; [key: string]: any };
export function replayItems(lines: LiveLine[]) {
  return lines.filter(l => l.text && l.text !== "…" && l.text !== "[Transcript unavailable]" && !l.interrupted)
    .slice(-16).map(l => realtimeTextItem(l.role, l.text));
}

/** Protocol reducer shared with tests; WebRTC handles the actual playback truncation on barge-in. */
export function liveProtocol(options: {
  send: (event: object) => void;
  lookup: (intent: LiveLookup) => GuideAnswer;
  line: (line: LiveLine) => void;
  status: (status: LiveStatus) => void;
  action: (answer: GuideAnswer) => void;
  error: (message: string) => void;
}) {
  let generation = 0, responseGeneration = -1, audioItem: string | undefined;
  const responses = new Map<string, number>();
  let activeResponse: string | undefined;
  let paused = false;
  const seen = new Set<string>();
  const interrupted = new Set<string>();
  const text = new Map<string, string>();
  const send = options.send;
  function interrupt() {
    generation++;
    if (audioItem) {
      interrupted.add(audioItem);
      options.line({ id: audioItem, role: "assistant", text: text.get(audioItem) ?? "", interrupted: true });
    }
    audioItem = undefined;
  }
  return {
    pause() {
      paused = true;
      interrupt();
      if (activeResponse) { send({ type: "response.cancel", response_id: activeResponse }); activeResponse = undefined; }
      send({ type: "output_audio_buffer.clear" });
      send({ type: "input_audio_buffer.clear" });
    },
    resume() { paused = false; },
    handle(e: LiveEvent) {
      switch (e.type) {
        case "input_audio_buffer.speech_started":
          interrupt();
          if (e.item_id) options.line({ id: e.item_id, role: "user", text: "…" });
          options.status("listening"); break;
        case "input_audio_buffer.speech_stopped": options.status("thinking"); break;
        case "conversation.item.input_audio_transcription.completed":
          options.line({ id: e.item_id, role: "user", text: String(e.transcript ?? "").slice(0, 2000) }); break;
        case "conversation.item.input_audio_transcription.failed":
          options.line({ id: e.item_id, role: "user", text: "[Transcript unavailable]" }); break;
        case "response.created":
          if (paused) { send({ type: "response.cancel", response_id: e.response?.id }); break; }
          activeResponse = e.response?.id; responseGeneration = generation;
          if (e.response?.id) responses.set(e.response.id, generation);
          if (responses.size > 100) responses.delete(responses.keys().next().value!);
          break;
        case "response.output_audio_transcript.delta":
          if (!paused && !interrupted.has(e.item_id) && (!e.response_id || responses.get(e.response_id) === generation)) {
            const value = ((text.get(e.item_id) ?? "") + (e.delta ?? "")).slice(0, 4000);
            text.set(e.item_id, value); audioItem = e.item_id;
            options.line({ id: e.item_id, role: "assistant", text: value });
            if (text.size > 40) text.delete(text.keys().next().value!);
          }
          break;
        case "output_audio_buffer.started":
          if (paused) send({ type: "output_audio_buffer.clear" }); else options.status("speaking"); break;
        case "output_audio_buffer.stopped":
          audioItem = undefined; options.status("listening"); break;
        case "output_audio_buffer.cleared": options.status("listening"); break;
        case "response.done": {
          if (e.response?.id === activeResponse) activeResponse = undefined;
          const owner = e.response?.id ? responses.get(e.response.id) : responseGeneration;
          if (e.response?.status === "failed") { if (!paused && owner === generation) options.error("The voice reply failed. End the call and reconnect when ready."); break; }
          let calls = 0;
          for (const item of e.response?.output ?? []) {
            if (item.type !== "function_call" || !item.call_id || seen.has(item.call_id)) continue;
            seen.add(item.call_id);
            if (seen.size > 100) seen.delete(seen.values().next().value!);
            let result: GuideAnswer = { title: "Try again", text: "That lookup is unavailable. Ask about a campus bench, current routes, or rest settings." };
            try {
              if (item.name === "look_up_walk") result = options.lookup(liveLookupSchema.parse(JSON.parse(item.arguments)));
            } catch { /* Invalid arguments never perform navigation or a lookup. */ }
            send({ type: "conversation.item.create", item: { type: "function_call_output", call_id: item.call_id, output: JSON.stringify(result) } });
            if (!paused && owner === generation) options.action(result);
            calls++;
          }
          if (!paused && calls && owner === generation && e.response.status === "completed") send({ type: "response.create" });
          break;
        }
        case "error":
          if (!["response_cancel_not_active", "input_audio_buffer_commit_empty"].includes(e.error?.code)) options.error("The voice connection had a problem. End the call and reconnect when ready.");
          break;
      }
    },
  };
}
