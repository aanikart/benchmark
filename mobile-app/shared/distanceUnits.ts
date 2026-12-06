export const M_PER_MILE = 1609.344;

/** Round only the displayed distance. A positive final approach must never appear as zero. */
export function fmtMiles(metres: number): string {
  const miles = metres / M_PER_MILE;
  if (miles > 0 && miles < 0.01) return "<0.01 mi";
  return `${Number(miles.toFixed(2)).toLocaleString("en-US", { maximumFractionDigits: 2 })} mi`;
}
