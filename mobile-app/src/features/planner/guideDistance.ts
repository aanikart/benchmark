import type { RouteResult } from "../../../shared/contracts";

/** From the beginning of a manually selected instruction to the end of a known route leg. */
export function distanceToWaypoint(route: RouteResult, stepIndex: number, waypointIndex: number): number | null {
  const step = route.steps[stepIndex];
  if (!step || waypointIndex <= step.legIndex || waypointIndex > route.legMetres.length) return null;
  const legTotal = route.legMetres[step.legIndex];
  const stepsOnLeg = route.steps.filter((s) => s.legIndex === step.legIndex);
  const described = stepsOnLeg.reduce((metres, s) => metres + s.distanceM, 0);
  // Some providers omit individual instructions. Don't turn missing distances into a short walk.
  if (Math.abs(described - legTotal) > Math.max(2, legTotal * 0.01)) return null;
  const completed = route.steps.slice(0, stepIndex)
    .filter((s) => s.legIndex === step.legIndex)
    .reduce((metres, s) => metres + s.distanceM, 0);
  return Math.max(0, legTotal - completed) +
    route.legMetres.slice(step.legIndex + 1, waypointIndex).reduce((sum, m) => sum + m, 0);
}
