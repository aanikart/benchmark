/** Optional standalone development server. Expo serves the same API automatically. */
import fs from "node:fs";
import http from "node:http";
import path from "node:path";
import { createRequire } from "node:module";
import { createOutingService } from "../server/outingService.ts";
import { createApiAdmitter } from "../server/apiAdmission.ts";
import { normalizeOverpass } from "../shared/normalizeOverpass.ts";
import { QUERY_VERSION } from "../shared/region.ts";
import { createVoiceService } from "../server/voiceService.ts";
import { MAX_CONVERSATION_BYTES } from "../shared/guideConversation.ts";
import { MAX_REQUEST_BYTES } from "../shared/handler.ts";

const require = createRequire(import.meta.url);
const env = { ...require("./loadEnv.cjs")(), ...process.env };
const recorded = JSON.parse(fs.readFileSync(path.join(import.meta.dirname, "../data/recorded/overpass-stanford.json"), "utf8"));
const admit = createApiAdmitter({
  supabaseUrl: env.EXPO_PUBLIC_SUPABASE_URL,
  publishableKey: env.EXPO_PUBLIC_SUPABASE_PUBLISHABLE_KEY,
  fetch,
});
const service = createOutingService({
  apiKey: env.ORS_API_KEY,
  admit,
  fetch,
  catalog: normalizeOverpass(recorded.response, {
    regionId: recorded.provenance.regionId, queryVersion: QUERY_VERSION,
    fetchedAt: recorded.provenance.recordedAt, origin: "recorded", now: new Date(),
  }),
  log: (entry) => console.info(JSON.stringify(entry)),
});
const handleVoice = createVoiceService(
  env.OPENAI_API_KEY,
  undefined,
  undefined,
  undefined,
  admit,
);
const port = Number(process.env.PORT ?? 8787);
const server = http.createServer(async (req, res) => {
  const controller = new AbortController();
  res.on("close", () => { if (!res.writableEnded) controller.abort(); });
  try {
    const voice = req.url === "/voice-api";
    if (!voice && req.url !== "/outing-api") { res.writeHead(404).end(); return; }
    const chunks: Buffer[] = [];
    let size = 0;
    for await (const chunk of req) {
      size += chunk.length;
      if (size > (voice ? MAX_CONVERSATION_BYTES : MAX_REQUEST_BYTES)) { res.writeHead(413).end(); return; }
      chunks.push(chunk);
    }
    const request = new Request(`http://localhost:${port}${req.url}`, {
      method: req.method,
      headers: { "content-type": req.headers["content-type"] ?? "" },
      body: req.method === "GET" || req.method === "HEAD" ? undefined : Buffer.concat(chunks),
      signal: controller.signal,
    });
    const response = await (voice ? handleVoice(request) : service.handle(request));
    res.writeHead(response.status, Object.fromEntries(response.headers));
    res.end(Buffer.from(await response.arrayBuffer()));
  } catch {
    if (!res.headersSent) res.writeHead(500, { "Content-Type": "application/json" });
    res.end(JSON.stringify({ ok: false, error: { code: "SOURCE_UNAVAILABLE", message: "Please retry." } }));
  }
});
server.listen(port, process.env.BENCHMARK_API_HOST ?? "0.0.0.0", () => {
  console.info(`Benchmark route service: http://localhost:${port}/outing-api`);
  if (!env.ORS_API_KEY) console.warn("Walking routes need ORS_API_KEY in mobile-app/.env. Places remain available.");
});
