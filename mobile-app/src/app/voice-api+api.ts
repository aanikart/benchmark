import { createVoiceService } from "../../server/voiceService";

// Expo can re-evaluate API route modules per request in dev. Share the admission budget.
const runtime = globalThis as typeof globalThis & {
  __benchmarkVoice?: { key?: string; handle: ReturnType<typeof createVoiceService> };
};
const key = process.env.OPENAI_API_KEY;
if (!runtime.__benchmarkVoice || runtime.__benchmarkVoice.key !== key) {
  runtime.__benchmarkVoice = { key, handle: createVoiceService(key) };
}
const handle = runtime.__benchmarkVoice.handle;
export function POST(request: Request) { return handle(request); }
export function GET(request: Request) { return handle(request); }
