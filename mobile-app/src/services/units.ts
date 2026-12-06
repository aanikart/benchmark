// Display units follow the wireframes (feet). All calculations stay in unrounded metres.
export const M_PER_FT = 0.3048;
export const ftToM = (ft: number) => ft * M_PER_FT;
export const mToFt = (m: number) => m / M_PER_FT;

/** Rounded for display only; comparisons never use this. */
export function fmtFt(m: number): string {
  const ft = mToFt(m);
  const rounded = ft >= 1000 ? Math.round(ft / 10) * 10 : Math.round(ft);
  return `${rounded.toLocaleString("en-US")} ft`;
}

export const LIMIT_STEP_FT = 50;
export const LIMIT_MIN_FT = 200; // ≈ 61 m (plan range 50–1,000 m)
export const LIMIT_MAX_FT = 3250; // ≈ 991 m
export const LIMIT_DEFAULT_FT = 300;

/** Shared illustration only. It is not a measured or personalized pace. */
export const ILLUSTRATIVE_PACE_FT_PER_MIN = 150;
export function walkMinutes(m: number) {
  return Math.max(1, Math.round(mToFt(m) / ILLUSTRATIVE_PACE_FT_PER_MIN));
}

export function limitHelper(ft: number) {
  const minutes = Math.max(1, Math.round(ft / ILLUSTRATIVE_PACE_FT_PER_MIN));
  return `~${minutes} min at an assumed ${ILLUSTRATIVE_PACE_FT_PER_MIN} ft/min`;
}
