/** Visual filtering only: these thresholds are not accuracy guarantees. */
export interface EstimatedPoint {
  x: number;
  y: number;
  visibility: number;
  presence?: number;
}
export type JointFocus = "Knee" | "Hip" | "Upper body";
export const focusEdges: Record<
  JointFocus,
  readonly (readonly [number, number])[]
> = {
  Knee: [
    [23, 25],
    [25, 27],
    [24, 26],
    [26, 28],
  ],
  Hip: [
    [11, 23],
    [23, 25],
    [12, 24],
    [24, 26],
    [23, 24],
  ],
  "Upper body": [
    [11, 12],
    [11, 13],
    [12, 14],
    [11, 23],
    [12, 24],
    [23, 24],
  ],
};
export function visiblePoint(p: EstimatedPoint | undefined) {
  return (
    !!p &&
    Number.isFinite(p.x) &&
    Number.isFinite(p.y) &&
    p.x >= 0 &&
    p.x <= 1 &&
    p.y >= 0 &&
    p.y <= 1 &&
    p.visibility >= 0.75 &&
    (p.presence === undefined || p.presence >= 0.75)
  );
}
export function visibleEdges(points: EstimatedPoint[], focus: JointFocus) {
  return focusEdges[focus].filter(
    ([a, b]) => visiblePoint(points[a]) && visiblePoint(points[b]),
  );
}
