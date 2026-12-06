import { MAX_VOICE_BYTES, VOICE_SAMPLE_RATE } from "../../../shared/walkGuide";

export interface QuestionRecording {
  finish(): Promise<ArrayBuffer>;
  cancel(): void;
}

/** Normalize device PCM to the Realtime input format, including Android sample-rate fallback. */
export function pcmMono(samples: Int16Array, rate: number, channels: number): Int16Array {
  if (rate === VOICE_SAMPLE_RATE && channels === 1) return samples;
  const frames = Math.floor(samples.length / channels);
  const out = new Int16Array(Math.floor(frames * VOICE_SAMPLE_RATE / rate));
  for (let i = 0; i < out.length; i++) {
    const frame = Math.floor(i * rate / VOICE_SAMPLE_RATE) * channels;
    let value = 0;
    for (let c = 0; c < channels; c++) value += samples[frame + c];
    out[i] = value / channels;
  }
  return out;
}

export function joinRecording(parts: Int16Array[]): ArrayBuffer {
  const size = Math.min(MAX_VOICE_BYTES / 2, parts.reduce((sum, p) => sum + p.length, 0));
  if (size < VOICE_SAMPLE_RATE / 4) throw new Error("The question was too short. Try speaking for a moment longer.");
  const out = new Int16Array(size);
  let offset = 0;
  for (const part of parts) {
    const next = part.subarray(0, size - offset);
    out.set(next, offset);
    offset += next.length;
    if (offset === size) break;
  }
  if (!out.some(v => Math.abs(v) > 30)) throw new Error("The microphone picked up silence. Check your input and try again.");
  return out.buffer;
}
