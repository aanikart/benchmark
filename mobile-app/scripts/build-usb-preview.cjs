#!/usr/bin/env node
// Build an installable ARM64 preview independently of the managed project and EAS profiles.
const fs = require("node:fs");
const os = require("node:os");
const path = require("node:path");
const { spawnSync } = require("node:child_process");
const readEnv = require("./loadEnv.cjs");

const root = path.resolve(__dirname, "..");
const output = path.join(root, "dist", "benchmark-usb-arm64.apk");
const args = process.argv.slice(2);
if (args.includes("--help")) {
  console.log(`Usage: node scripts/build-usb-preview.cjs [--install]
Build an ARM64 release APK for a USB-connected Android device, using Node 22,
the Android SDK and a JDK. Start npm run dev:api on port 8787 on this computer.
--install installs the APK with adb and reverses the API and local Supabase ports.
For cloud notes, supply EXPO_PUBLIC_SUPABASE_URL and EXPO_PUBLIC_SUPABASE_PUBLISHABLE_KEY
in the environment or mobile-app/.env. Use an HTTPS URL or a local loopback URL.`);
  process.exit(0);
}
if (args.some(arg => arg !== "--install")) throw new Error("Unknown option. See --help.");

function run(command, argv, cwd, env) {
  const { error, status } = spawnSync(command, argv, { cwd, env, stdio: "inherit" });
  if (error) throw error;
  if (status !== 0) throw new Error(command + " failed (exit " + status + ").");
}

function supabaseConfig() {
  const config = { ...readEnv(), ...process.env };
  const url = config.EXPO_PUBLIC_SUPABASE_URL?.trim();
  const key = config.EXPO_PUBLIC_SUPABASE_PUBLISHABLE_KEY?.trim();
  if (!url && !key) return {};
  if (!url || !key) throw new Error("Supply both the Supabase URL and its public key, or leave both empty.");
  let parsed;
  try { parsed = new URL(url); } catch { throw new Error("Invalid Supabase URL."); }
  const local = parsed.protocol === "http:" && ["127.0.0.1", "localhost"].includes(parsed.hostname);
  if ((!local && parsed.protocol !== "https:") || parsed.username || parsed.password || parsed.search || parsed.hash) {
    throw new Error("Use a Supabase HTTPS project URL or a loopback HTTP URL without credentials.");
  }
  // Accept a publishable key or the legacy anon JWT. A service-role key must never enter a bundle.
  let role;
  try { role = JSON.parse(Buffer.from(key.split(".")[1], "base64url").toString()).role; } catch {}
  if (!key.startsWith("sb_publishable_") && role !== "anon") throw new Error("A Supabase publishable or anon key is required.");
  if (local) parsed.hostname = "127.0.0.1";
  return { url: parsed.href.replace(/\/$/, ""), key, port: local ? parsed.port || "80" : null };
}

const cloud = supabaseConfig();
const env = { ...process.env, CI: "1", NODE_ENV: "production", EXPO_NO_DOTENV: "1" };
for (const name of Object.keys(env)) {
  if (/^(EXPO_PUBLIC_|OPENAI_|ORS_|SUPABASE_)/.test(name)) delete env[name];
}
env.EXPO_PUBLIC_OUTING_API_URL = "http://127.0.0.1:8787/outing-api";
env.EXPO_PUBLIC_VOICE_API_URL = "http://127.0.0.1:8787/voice-api";
if (cloud.url) {
  env.EXPO_PUBLIC_SUPABASE_URL = cloud.url;
  env.EXPO_PUBLIC_SUPABASE_PUBLISHABLE_KEY = cloud.key;
}

const staging = fs.mkdtempSync(path.join(os.tmpdir(), "benchmark-usb-"));
try {
  for (const item of ["assets", "data", "plugins", "public", "server", "shared", "src", "package.json", "package-lock.json", "tsconfig.json"]) {
    fs.cpSync(path.join(root, item), path.join(staging, item), { recursive: true });
  }
  const config = JSON.parse(fs.readFileSync(path.join(root, "app.json"), "utf8"));
  config.expo.name += " USB";
  config.expo.android.package += ".usb";
  config.expo.scheme += "-usb";
  fs.writeFileSync(path.join(staging, "app.json"), JSON.stringify(config, null, 2));
  run("npm", ["ci", "--include=dev", "--no-audit", "--no-fund"], staging, env);
  run(path.join(staging, "node_modules/.bin/expo"), ["prebuild", "-p", "android", "--no-install"], staging, env);

  const android = path.join(staging, "android");
  const release = path.join(android, "app/src/release");
  fs.mkdirSync(path.join(release, "res/xml"), { recursive: true });
  fs.writeFileSync(path.join(release, "AndroidManifest.xml"),
    '<manifest xmlns:android="http://schemas.android.com/apk/res/android"><application android:networkSecurityConfig="@xml/benchmark_usb_network"/></manifest>\n',
    { flag: "wx" });
  fs.writeFileSync(path.join(release, "res/xml/benchmark_usb_network.xml"), `<network-security-config>
  <base-config cleartextTrafficPermitted="false"/>
  <domain-config cleartextTrafficPermitted="true"><domain includeSubdomains="false">127.0.0.1</domain></domain-config>
</network-security-config>\n`);
  run("./gradlew", [":app:assembleRelease", "-PreactNativeArchitectures=arm64-v8a", "--max-workers=3", "--build-cache"], android, env);
  fs.mkdirSync(path.dirname(output), { recursive: true });
  const pending = output + "." + process.pid + ".tmp";
  try {
    fs.copyFileSync(path.join(android, "app/build/outputs/apk/release/app-release.apk"), pending);
    fs.renameSync(pending, output);
  } finally { fs.rmSync(pending, { force: true }); }
  console.log("Built " + output);
} finally {
  fs.rmSync(staging, { recursive: true, force: true });
}

const ports = [...new Set(["8787", cloud.port].filter(Boolean))];
const sdk = env.ANDROID_HOME || env.ANDROID_SDK_ROOT;
const adb = sdk ? path.join(sdk, "platform-tools/adb") : "adb";
if (args.includes("--install")) {
  for (const port of ports) run(adb, ["reverse", "tcp:" + port, "tcp:" + port], root, env);
  run(adb, ["install", "-r", output], root, env);
} else {
  console.log("To connect this build over USB, run:");
  for (const port of ports) console.log("adb reverse tcp:" + port + " tcp:" + port);
  console.log("adb install -r dist/benchmark-usb-arm64.apk");
}
