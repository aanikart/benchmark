import { createVoiceService } from "../../server/voiceService";
import { createApiAdmitter } from "../../server/apiAdmission";

// Expo can re-evaluate API route modules per request in dev. Share the admission budget.
const runtime = globalThis as typeof globalThis & {
  __benchmarkVoice?: { configKey: string; handle: ReturnType<typeof createVoiceService> };
};
const key = process.env.OPENAI_API_KEY;
const supabaseUrl = process.env.EXPO_PUBLIC_SUPABASE_URL;
const publishableKey = process.env.EXPO_PUBLIC_SUPABASE_PUBLISHABLE_KEY;
const configKey = [key ?? "", supabaseUrl ?? "", publishableKey ?? ""].join("\u0000");
if (!runtime.__benchmarkVoice || runtime.__benchmarkVoice.configKey !== configKey) {
  runtime.__benchmarkVoice = {
    configKey,
    handle: createVoiceService(
      key,
      undefined,
      undefined,
      undefined,
      createApiAdmitter({ supabaseUrl, publishableKey, fetch }),
    ),
  };
}
const handle = runtime.__benchmarkVoice.handle;
export function POST(request: Request) { return handle(request); }
export function GET(request: Request) { return handle(request); }
