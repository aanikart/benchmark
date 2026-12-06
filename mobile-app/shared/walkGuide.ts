import { z } from "zod";

export const VOICE_SAMPLE_RATE = 24_000;
export const VOICE_SECONDS = 15;
export const MAX_VOICE_BYTES = VOICE_SAMPLE_RATE * 2 * VOICE_SECONDS;
export const guideTopics = ["nearest_bench", "compare_routes", "rest_settings", "unsupported"] as const;

export const guideIntentSchema = z.object({
  topic: z.enum(guideTopics),
  landmark: z.string().max(100).nullable(),
  backrest: z.boolean(),
  armrests: z.boolean(),
});
export type GuideIntent = z.infer<typeof guideIntentSchema>;
export const quickQuestion = (topic: GuideIntent["topic"]): GuideIntent => ({
  topic, landmark: null, backrest: false, armrests: false,
});
