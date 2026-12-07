import Constants from "expo-constants";
import { Platform } from "react-native";
import { guideIntentSchema } from "../../../shared/walkGuide";
import { resolveApiUrl } from "../../services/outingApi";
import { conversationReplySchema, type ConversationRequest } from "../../../shared/guideConversation";

async function authorizationHeaders() {
  const { currentAccessToken } = await import("../../services/cloud/sessionToken");
  const token = await currentAccessToken();
  if (!token) throw new Error("Sign in to your Benchmark account to use online voice.");
  return { Authorization: "Bearer " + token };
}

export function serviceUrl() {
  const explicit = process.env.EXPO_PUBLIC_VOICE_API_URL?.trim();
  if (explicit) return explicit;
  const web = Platform.OS === "web" && typeof window !== "undefined" ? window.location.origin : undefined;
  const base = resolveApiUrl(undefined, web ?? Constants.expoConfig?.hostUri, !!web || __DEV__);
  if (!base) throw new Error("Voice is not configured for this build. Choose a question below.");
  return new URL("/voice-api", base).href;
}

export async function checkVoice(signal: AbortSignal) {
  const response = await fetch(serviceUrl(), { signal, headers: await authorizationHeaders() });
  if (!response.ok || !(await response.json()).available) throw new Error("Voice is unavailable. Choose a question below.");
}

export async function askByVoice(audio: ArrayBuffer, signal: AbortSignal) {
  const response = await fetch(serviceUrl(), {
    method: "POST",
    headers: { "Content-Type": "application/octet-stream", ...await authorizationHeaders() },
    body: audio,
    signal,
  });
  const result = await response.json();
  if (!response.ok) throw new Error(typeof result.message === "string" ? result.message : "Voice is unavailable. Choose a question below.");
  return guideIntentSchema.parse(result.intent);
}

export async function askConversation(input: ConversationRequest, signal: AbortSignal) {
  const response = await fetch(serviceUrl(), {
    method: "POST",
    headers: { "Content-Type": "application/json", ...await authorizationHeaders() },
    body: JSON.stringify(input),
    signal,
  });
  const result = await response.json();
  if (!response.ok) throw new Error(typeof result.message === "string" ? result.message : "Voice could not connect. Please try again.");
  return conversationReplySchema.parse(result.reply);
}
