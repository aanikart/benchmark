import { M_PER_MILE, fmtMiles } from "../../shared/distanceUnits";
export { M_PER_MILE, fmtMiles };
// Routing and saved snapshots retain metre geometry. Legacy planner state stores feet.
export const M_PER_FT = 0.3048;
export const FT_PER_MILE = 5280;
export const ftToM = (ft: number) => ft * M_PER_FT;
export const mToFt = (m: number) => m / M_PER_FT;
export const mphToFtPerMinute = (mph: number) => mph * FT_PER_MILE / 60;
export const ftPerMinuteToMph = (pace: number) => pace * 60 / FT_PER_MILE;
export const fmtMph = (ftPerMinute: number) => String(Number(ftPerMinuteToMph(ftPerMinute).toFixed(2)));

export function fmtLimit(feet: number): string {
  const miles = feet / FT_PER_MILE;
  const shown = Number(miles.toFixed(3));
  return `${Math.abs(miles - shown) > 0.0000001 ? "≈ " : ""}${shown} mi`;
}

/** Spell out labels for synthesized speech and include the short-distance qualifier. */
export function speakableDistances(text: string): string {
  return text.replace(/(?:about )?<0\.01 mi\b/gi, "less than 0.01 miles")
    .replace(/≈ /g, "about ").replace(/\b(\d+(?:\.\d+)?) mi\b/g, (_, n: string) => `${n} ${Number(n) === 1 ? "mile" : "miles"}`)
    .replace(/\bmph\b/g, "miles per hour");
}

export const spokenMiles = (metres: number) => speakableDistances(fmtMiles(metres));

export const LIMIT_MIN_MILES = 0.04;
export const LIMIT_MAX_MILES = 0.62;
export const LIMIT_STEP_MILES = 0.01;
export const LIMIT_MIN_FT = 200; // Accept the lower end of existing saved plans on reopen.
export const LIMIT_MAX_FT = LIMIT_MAX_MILES * FT_PER_MILE;
export const LIMIT_DEFAULT_FT = 0.06 * FT_PER_MILE;
export const ILLUSTRATIVE_MPH = 1.7;

export function stepLimitFt(feet: number, direction: -1 | 1) {
  const raw = feet / FT_PER_MILE * 100;
  const hundredths = direction > 0 ? Math.floor(raw + 1e-9) + 1 : Math.ceil(raw - 1e-9) - 1;
  return Math.max(LIMIT_MIN_MILES, Math.min(LIMIT_MAX_MILES, hundredths / 100)) * FT_PER_MILE;
}

export function timeLimitFt(minutes: number, mph: number): number | null {
  const miles = minutes * mph / 60;
  if (!Number.isFinite(miles) || minutes <= 0 || mph < 0.5 || mph > 4.6 ||
    miles < LIMIT_MIN_MILES - 1e-10 || miles > LIMIT_MAX_MILES + 1e-10) return null;
  return Math.min(LIMIT_MAX_FT, miles * FT_PER_MILE);
}

export function walkMinutes(metres: number) {
  return Math.max(1, Math.round(metres / M_PER_MILE / ILLUSTRATIVE_MPH * 60));
}
export function limitHelper(ft: number) {
  return `~${walkMinutes(ftToM(ft))} min at an assumed ${ILLUSTRATIVE_MPH} mph`;
}
