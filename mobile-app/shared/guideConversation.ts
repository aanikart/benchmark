import { z } from "zod";
import { guideTopics, MAX_VOICE_BYTES } from "./walkGuide.ts";

export const HISTORY_TURNS = 8;
export const MAX_CONVERSATION_BYTES = Math.ceil(MAX_VOICE_BYTES * 4 / 3) + 40_000;
export const conversationTurnSchema = z.object({
  user: z.string().trim().min(1).max(500),
  assistant: z.string().trim().min(1).max(2000),
}).strict();
export type ConversationTurn = z.infer<typeof conversationTurnSchema>;
/** Realtime GA uses output_text for restored assistant messages (not the beta API's text). */
export const realtimeTextItem = (role: "user" | "assistant", text: string) => ({
  type: "message", role, content: [{ type: role === "user" ? "input_text" : "output_text", text }],
});
export const conversationRequestSchema = z.object({
  text: z.string().trim().min(1).max(500).optional(),
  audio: z.string().min(1).max(Math.ceil(MAX_VOICE_BYTES * 4 / 3)).optional(),
  history: z.array(conversationTurnSchema).max(HISTORY_TURNS),
  context: z.string().max(10_000),
}).strict().refine(v => !!v.text !== !!v.audio, "Supply text or audio, not both.");
export type ConversationRequest = z.infer<typeof conversationRequestSchema>;
export const conversationReplySchema = z.object({
  user: z.string().trim().min(1).max(500),
  topic: z.enum([...guideTopics, "conversation"]),
  landmark: z.string().max(100).nullable(),
  backrest: z.boolean(),
  armrests: z.boolean(),
  reply: z.string().trim().max(1200),
}).strict().refine(v => v.topic !== "conversation" || v.reply.length > 0);
export type ConversationReply = z.infer<typeof conversationReplySchema>;
