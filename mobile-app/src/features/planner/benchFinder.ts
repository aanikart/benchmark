import type { LonLat, Place, SeatingPrefs } from "../../../shared/contracts";
import { seatEligibility } from "../../../shared/eligibility";
import { distanceM } from "../../../shared/geo";

export interface BenchMatch {
  place: Place;
  distanceMetres: number | null;
}

export function findBenches(
  places: readonly Place[],
  prefs: SeatingPrefs,
  origin?: Place,
  filters: { backrest?: boolean; armrests?: boolean } = {},
): BenchMatch[] {
  const required = {
    ...prefs,
    requireBackrest: prefs.requireBackrest || !!filters.backrest,
    requireArmrests: prefs.requireArmrests || !!filters.armrests,
  };
  return places
    .filter((p) =>
      p.kind === "bench" &&
      p.id !== origin?.id &&
      seatEligibility(p, required).eligible,
    )
    .map((place) => ({
      place,
      distanceMetres: origin ? distanceM(origin.displayCoordinate, place.displayCoordinate) : null,
    }))
    .sort((a, b) =>
      (a.distanceMetres ?? 0) - (b.distanceMetres ?? 0) ||
      (a.place.name ?? "").localeCompare(b.place.name ?? "") ||
      a.place.id.localeCompare(b.place.id),
    );
}

/** Use a real catalog landmark for the initial campus browse. Never infer a user's location. */
export function browseLandmark(places: readonly Place[]): Place | undefined {
  const landmarks = places.filter((p) => p.role === "landmark" && p.name && p.routingPoint);
  return landmarks.find((p) => p.id === "node/6558649951") ??
    landmarks.sort((a, b) => a.name!.localeCompare(b.name!) || a.id.localeCompare(b.id))[0];
}


export function directionFrom(from: LonLat, to: LonLat): string {
  const east = (to[0] - from[0]) * Math.cos((to[1] + from[1]) * Math.PI / 360);
  const north = to[1] - from[1];
  if (!east && !north) return "";
  const octant = Math.round(Math.atan2(east, north) * 4 / Math.PI);
  return ["N", "NE", "E", "SE", "S", "SW", "W", "NW"][(octant + 8) % 8];
}
