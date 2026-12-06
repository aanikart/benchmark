import { z } from "zod";
import { LIMIT_MAX_FT, LIMIT_MIN_FT } from "../../services/units";
import type { PlannerAction, PlannerState } from "./PlannerContext";

const KEY = "benchmark.planner-preferences.v1";
const schema = z.object({
  limitFt: z.number().finite().min(LIMIT_MIN_FT).max(LIMIT_MAX_FT),
  requireBackrest: z.boolean(),
  requireArmrests: z.boolean().default(false),
  allowPicnicTables: z.boolean(),
  timePreference: z.object({
    minutes: z.number().finite().positive(),
    feetPerMinute: z.number().finite().positive(),
  }).optional(),
}).refine(p => !p.timePreference ||
  Math.round(p.timePreference.minutes * p.timePreference.feetPerMinute) === Math.round(p.limitFt));

export type LocalPreferences = z.infer<typeof schema>;

export function localPreferences(state: PlannerState): LocalPreferences {
  const { limitFt, requireBackrest, requireArmrests, allowPicnicTables, timePreference } = state;
  return { limitFt, requireBackrest, requireArmrests, allowPicnicTables, timePreference };
}

/** Repeating a saved plan can restore different settings for that draft without replacing
 * the user's personal defaults. A distance edit changes only the personal distance. */
export function preferencesToRemember(action: PlannerAction, next: PlannerState, personal: LocalPreferences): LocalPreferences | null {
  if (action.type === "applyPreferences") return localPreferences(next);
  if (action.type === "setLimit") return { ...personal, limitFt: next.limitFt, timePreference: undefined };
  return null;
}

let writes = Promise.resolve();

function deviceStorage(): typeof import("@react-native-async-storage/async-storage").default {
  return require("@react-native-async-storage/async-storage").default;
}

export async function loadPreferences(): Promise<LocalPreferences | null> {
  await writes;
  const raw = await deviceStorage().getItem(KEY);
  return raw === null ? null : schema.parse(JSON.parse(raw));
}

/** Native writes are asynchronous. Preserve edit order even after an earlier write fails. */
export function savePreferences(value: LocalPreferences): Promise<void> {
  const next = writes.then(async () => {
    await deviceStorage().setItem(KEY, JSON.stringify(schema.parse(value)));
  });
  writes = next.catch(() => {});
  return next;
}
