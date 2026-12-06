import { VOICE_SAMPLE_RATE, VOICE_SECONDS } from "../../../shared/walkGuide";
import { joinRecording, type QuestionRecording } from "./pcm";

export async function startQuestion(signal: AbortSignal): Promise<QuestionRecording> {
  if (!navigator.mediaDevices?.getUserMedia || typeof MediaRecorder === "undefined" || typeof OfflineAudioContext === "undefined") {
    throw new Error("Voice needs a browser with microphone support on HTTPS or localhost. You can still choose a question below.");
  }
  let stream: MediaStream;
  try { stream = await navigator.mediaDevices.getUserMedia({ audio: { channelCount: 1 }, video: false }); }
  catch { throw new Error("The microphone is unavailable. Check your browser permissions or choose a question below."); }
  const release = () => stream.getTracks().forEach(track => track.stop());
  if (signal.aborted) { release(); throw new Error("Cancelled."); }
  const chunks: Blob[] = [];
  let recorder: MediaRecorder;
  try {
    recorder = new MediaRecorder(stream);
    recorder.ondataavailable = ({ data }) => { if (data.size) chunks.push(data); };
    recorder.start();
  } catch (error) { release(); throw error; }
  const stopped = new Promise<void>((resolve, reject) => {
    recorder.onstop = () => { release(); resolve(); };
    recorder.onerror = () => { release(); reject(new Error("The microphone stopped. Please try again.")); };
  });
  // A device can disappear before Finish is pressed.
  void stopped.catch(() => {});
  const stop = () => {
    if (recorder.state !== "inactive") recorder.stop();
    release();
  };
  return {
    cancel: stop,
    async finish() {
      stop();
      await stopped;
      const bytes = await new Blob(chunks, { type: recorder.mimeType }).arrayBuffer();
      const ctx = new OfflineAudioContext(1, 1, VOICE_SAMPLE_RATE);
      const decoded = await ctx.decodeAudioData(bytes);
      const length = Math.min(decoded.length, VOICE_SAMPLE_RATE * VOICE_SECONDS);
      const pcm = new Int16Array(length);
      const channels = Array.from({ length: decoded.numberOfChannels }, (_, c) => decoded.getChannelData(c));
      for (let i = 0; i < length; i++) {
        const mono = channels.reduce((sum, ch) => sum + ch[i], 0) / channels.length;
        pcm[i] = Math.max(-32768, Math.min(32767, Math.round(mono * 32768)));
      }
      return joinRecording([pcm]);
    },
  };
}
