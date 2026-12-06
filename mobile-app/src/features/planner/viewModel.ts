import type { CandidateRoute, Place, SeatingPrefs } from "../../../shared/contracts";
import { REASON_TEXT } from "../../../shared/eligibility";
import type { ExclusionReason } from "../../../shared/eligibility";
import { evaluateCandidate } from "../../../shared/routeMetrics";
import type { CandidateEvaluation } from "../../../shared/routeMetrics";
import { formatSourceDate } from "../../../shared/sourceDates";
import { fmtMiles } from "../../services/units";

const KIND_LABEL: Record<Place["kind"], string> = {
  bench: "Bench",
  picnic_table: "Picnic table",
  shelter: "Shelter",
  artwork: "Artwork",
  viewpoint: "Viewpoint",
  library: "Library",
  cafe: "Café",
  community_centre: "Community center",
};
const KIND_ICON = {
  bench: "bench", picnic_table: "table-picnic", shelter: "home-roof", artwork: "palette", viewpoint: "binoculars",
  library: "bookshelf", cafe: "coffee", community_centre: "account-group",
} as const satisfies Record<Place["kind"], string>;

const KIND_TONE = {
  bench: "seat", picnic_table: "seat", shelter: "seat", artwork: "art", viewpoint: "art",
  library: "library", cafe: "cafe", community_centre: "community",
} as const satisfies Record<Place["kind"], import("../../theme/tokens").Tone>;
export const kindTone = (p: Place) => KIND_TONE[p.kind];

export const kindLabel = (p: Place) => KIND_LABEL[p.kind];
export const kindIcon = (p: Place) => KIND_ICON[p.kind];
/** Source name, or a neutral label. Never an invented local name. */
export const placeLabel = (p: Place | undefined) =>
  !p ? "Unknown place" : (p.name ?? `Mapped ${KIND_LABEL[p.kind].toLowerCase()}`);

/** Map context distinguishes unnamed seats that otherwise share the same generic label. */
export function contextualPlaceLabel(p: Place | undefined, context?: string) {
  return p?.role === "seat" && !p.name && context
    ? `${kindLabel(p)} ${context}` : placeLabel(p);
}

/** Short type line, with the artist for artworks when mapped. */
export function kindLine(p: Place): string {
  const artist = p.kind === "artwork" ? p.tags.artist_name : undefined;
  return artist ? `Artwork · ${artist}` : KIND_LABEL[p.kind];
}

export const known = (v: "yes" | "no" | "unknown") => (v === "yes" ? "Yes" : v === "no" ? "No" : "Not mapped");

export function seatSummary(p: Place): string {
  const back = p.backrest === "yes" ? "Has a backrest" : p.backrest === "no" ? "No backrest" : "Backrest unknown";
  const edited = p.sourceEditedAt ? ` · Map edited ${formatSourceDate(p.sourceEditedAt.slice(0, 7))}` : "";
  return back + edited;
}

export const reasonText = (r: string) => REASON_TEXT[r as ExclusionReason] ?? "Not counted";

export interface RouteCardModel {
  id: string;
  title: string;
  evaluation: CandidateEvaluation;
  countedStops: number;
  uncountedStops: number;
  tradeoff: string;
  a11ySummary: string;
}

/** One derived view model per candidate: card, timeline and screen-reader text share it. */
export function routeCardModel(
  candidate: CandidateRoute,
  direct: CandidateRoute,
  placesById: ReadonlyMap<string, Place>,
  prefs: SeatingPrefs,
  previewWithout: ReadonlySet<string>,
): RouteCardModel {
  const evaluation = evaluateCandidate(candidate, placesById, prefs, previewWithout);
  const { analysis, stops } = evaluation;
  const counted = stops.filter((s) => s.counted).length;
  const uncounted = stops.length - counted;
  const isDirect = candidate.kind === "direct";
  const title = isDirect
    ? "Straight there"
    : `Via ${placeLabel(placesById.get(candidate.stopPlaceIds[0])).replace(/^Mapped /, "a mapped ")}` +
      (candidate.stopPlaceIds.length > 1 ? " + 1 more" : "");

  let tradeoff: string;
  if (isDirect) {
    tradeoff = analysis.withinMappedPreference
      ? "Within your chosen distance; no rest stop planned."
      : "Longer than your chosen distance; no rest stop planned.";
  } else {
    const extra = analysis.totalMetres - direct.route.totalMetres;
    const seats = counted === 1 ? "a mapped rest stop" : `${counted} mapped rest stops`;
    const head =
      counted === 0
        ? "None of the stops on this way count as a rest with your current settings."
        : extra < 1
          ? `No extra walking, and you get ${seats} on the way.`
          : `A ${fmtMiles(extra)} detour that gives you ${seats}.`;
    tradeoff = analysis.withinMappedPreference || counted === 0
      ? head
      : `${head} One stretch is still longer than you'd like.`;
  }

  const a11ySummary =
    `${title}. About ${fmtMiles(analysis.totalMetres)} in all. Longest stretch without a pause about ` +
    `${fmtMiles(analysis.longestMappedStretchMetres)}, ` +
    `${analysis.withinMappedPreference ? "within" : "longer than"} your pause distance. ` +
    (counted ? `${counted} bench stop${counted === 1 ? "" : "s"}. ` : "No rest stop planned. ") +
    "Benches are from map data and aren't confirmed.";

  return { id: candidate.id, title, evaluation, countedStops: counted, uncountedStops: uncounted, tradeoff, a11ySummary };
}

/** "The Walking Man in Rodin Sculpture Garden" when arriving inside a grouped/outlined place. */
export function destinationLabel(p: Place | undefined, via: { name: string } | null, context?: string): string {
  if (!via) return contextualPlaceLabel(p, context);
  return p ? `${placeLabel(p)}, ${via.name}` : via.name;
}

/** Deterministic ranking of the candidates actually returned, not a global optimum.
 * A null recommendation keeps over-limit routes from being presented as a match.
 */
export function recommendRoute(models: readonly RouteCardModel[]): RouteCardModel | null {
  return [...models]
    .filter((m) => m.evaluation.analysis.withinMappedPreference)
    .sort((a, b) => a.evaluation.analysis.totalMetres - b.evaluation.analysis.totalMetres || a.id.localeCompare(b.id))[0] ?? null;
}
