import { AppState } from "react-native";
import { MAX_VOICE_BYTES, VOICE_SAMPLE_RATE } from "../../../shared/walkGuide";
import { joinRecording, pcmMono, type QuestionRecording } from "./pcm";

// A permission dialog or a native stream startup can resolve after Cancel. Finish
// releasing that attempt before another startup can acquire the audio session.
let opening: Promise<void> = Promise.resolve();

export function startQuestion(signal: AbortSignal, permissionDialog?: (visible: boolean) => void): Promise<QuestionRecording> {
  const next = opening.then(() => openMicrophone(signal, permissionDialog));
  opening = next.then(() => {}, () => {});
  return next;
}

async function waitForReturnFromPermission(signal: AbortSignal): Promise<void> {
  if (!AppState.currentState || AppState.currentState === "active") return;
  await new Promise<void>((resolve, reject) => {
    const fail = () => finish(false);
    const subscription = AppState.addEventListener("change", state => { if (state === "active") finish(true); });
    const timer = setTimeout(fail, 2000);
    function finish(active: boolean) {
      clearTimeout(timer);
      subscription.remove();
      signal.removeEventListener("abort", fail);
      if (active) resolve();
      else reject(new Error("Microphone access changed. Return to Benchmark and try again."));
    }
    signal.addEventListener("abort", fail, { once: true });
    if (signal.aborted) fail();
    else if (AppState.currentState === "active") finish(true);
  });
}

async function openMicrophone(signal: AbortSignal, permissionDialog?: (visible: boolean) => void): Promise<QuestionRecording> {
  // Load on demand so older Expo clients can still open the guide and use quick answers.
  const { AudioModule, requestRecordingPermissionsAsync } = require("expo-audio") as typeof import("expo-audio");
  if (signal.aborted) throw new Error("Cancelled.");
  // Android's permission Activity briefly backgrounds the app. Never open a mic until
  // permission is granted and Benchmark has actually returned to the foreground.
  permissionDialog?.(true);
  try {
    const permission = await requestRecordingPermissionsAsync();
    if (!permission.granted) throw new Error("Microphone access is off. Allow it in device settings or choose a question below.");
    await waitForReturnFromPermission(signal);
  } finally { permissionDialog?.(false); }
  if (signal.aborted) throw new Error("Cancelled.");
  const stream = new AudioModule.AudioStream({ sampleRate: VOICE_SAMPLE_RATE, channels: 1, encoding: "int16" });
  let samples = 0;
  let closed = false;
  const parts: Int16Array[] = [];
  const sub = stream.addListener("audioStreamBuffer", frame => {
    if (closed || samples >= MAX_VOICE_BYTES / 2) return;
    const chunk = pcmMono(new Int16Array(frame.data), frame.sampleRate, frame.channels);
    parts.push(chunk);
    samples += chunk.length;
  });
  function close() {
    if (closed) return;
    closed = true;
    sub.remove();
    stream.stop();
    stream.release();
    // Expo deactivates the session on stop. Speech uses its own system audio session.
  }
  try {
    await stream.start();
    if (signal.aborted) throw new Error("Cancelled.");
  } catch (error) { close(); throw error; }
  return {
    cancel: close,
    async finish() { close(); return joinRecording(parts); },
  };
}
