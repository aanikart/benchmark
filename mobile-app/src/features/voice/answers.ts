import type { Comparison, Place } from "../../../shared/contracts";
import type { GuideIntent } from "../../../shared/walkGuide";
import type { LiveLookup } from "../../../shared/liveGuide";
import { findBenches } from "../planner/benchFinder";
import { prefsOf, requirementsChanged, type PlannerState } from "../planner/PlannerContext";
import { placeLabel, recommendRoute, routeCardModel } from "../planner/viewModel";
import { fmtLimit, fmtMiles } from "../../services/units";

type Action =
  | { screen: "start" | "preferences" | "compare" | "plan"; label: string }
  | { screen: "place"; id: string; anchorId: string; label: string };

export interface GuideAnswer {
  title: string;
  text: string;
  action?: Action;
}

export interface Facts {
  state: PlannerState;
  places: readonly Place[];
  placesById: ReadonlyMap<string, Place>;
  placeContext: ReadonlyMap<string, string>;
  comparison?: Comparison;
}

function normalizeName(text: string) {
  return text.normalize("NFD").replace(/[\u0300-\u036f]/g, "").replace(/[^a-z0-9 ]/gi, "").trim().toLowerCase();
}

function seatFeatures(place: Place) {
  const back = place.backrest === "yes" ? "A backrest is mapped." : place.backrest === "no" ? "It is mapped without a backrest." : "The backrest is unrecorded.";
  const arms = place.armrest === "yes" ? " Armrests are mapped." : place.armrest === "no" ? " It is mapped without armrests." : " Armrests are unrecorded.";
  return back + arms;
}

export function answerLiveQuestion(intent: LiveLookup, facts: Facts): GuideAnswer {
  if (!intent.benchId) return answerWalkQuestion(intent, facts);
  const place = facts.placesById.get(intent.benchId);
  if (!place || place.role !== "seat") return { title: "Seat unavailable", text: "That seat is no longer in the downloaded map. Ask for a new search; I cannot verify the old seat's features." };
  return { title: "That bench", text: `${placeLabel(place)}. ${seatFeatures(place)} Current availability and approaches are unconfirmed.` };
}

function nearestBench(intent: GuideIntent, facts: Facts): GuideAnswer {
  const { state, places, placesById, placeContext } = facts;
  const name = intent.landmark && normalizeName(intent.landmark);
  let anchor = placesById.get(state.originId ?? "");
  if (name) {
    const named = places.filter(p => p.role === "landmark" && p.name);
    const exact = named.filter(p => normalizeName(p.name!) === name);
    const matches = exact.length ? exact : named.filter(p => normalizeName(p.name!).includes(name));
    if (matches.length !== 1) {
      return {
        title: matches.length ? "Which starting place?" : "Choose a mapped place",
        text: matches.length ? "Several campus places match that name. Choose the one you mean to find its nearest eligible bench." :
          "That landmark could not be matched to one of the downloaded campus places. Choose a starting place to try again.",
        action: { screen: "start", label: "Choose a starting place" },
      };
    }
    anchor = matches[0];
  }
  if (!anchor) return {
    title: "Where will you begin?", text: "Choose your starting place so I can find the closest mapped bench that fits your seat settings.",
    action: { screen: "start", label: "Choose a starting place" },
  };
  const [hit] = findBenches(places, prefsOf(state), anchor, { backrest: intent.backrest, armrests: intent.armrests });
  if (!hit || hit.distanceMetres === null) return {
    title: "No matching bench", text: "The downloaded map has no bench matching those seating requirements. You can review your settings or ask about another seat feature.",
    action: { screen: "preferences", label: "Review rest settings" },
  };
  const { place, distanceMetres } = hit;
  const context = placeContext.get(place.id);
  return {
    title: "Nearest matching bench",
    text: `${placeLabel(place)}${context ? " " + context : ""} is about ${fmtMiles(distanceMetres)} in a straight line from ${anchor.coordinateKind === "area_center" ? "the mapped center of " : ""}${placeLabel(anchor)}. ${seatFeatures(place)} Walking distance and current availability are unconfirmed.`,
    action: { screen: "place", id: place.id, anchorId: anchor.id, label: "See bench details" },
  };
}

/** Only planning facts are sent, never journal entries, recordings or account data. */
export function conversationContext(facts: Facts): string {
  const lookup = (topic: GuideIntent["topic"]) => answerWalkQuestion({ topic, landmark: null, backrest: false, armrests: false }, facts).text;
  return JSON.stringify({
    settings: lookup("rest_settings"), routes: lookup("compare_routes"), nearestToStart: lookup("nearest_bench"),
    startingPlace: facts.placesById.get(facts.state.originId ?? "")?.name ?? null,
    destination: facts.placesById.get(facts.state.destinationId ?? "")?.name ?? null,
    scope: "Stanford campus. Manual guide, no location tracking. Mapped seats and approaches unconfirmed. No medical assessment. Settings only change when the user edits them.",
  });
}

export function answerWalkQuestion(intent: GuideIntent, facts: Facts): GuideAnswer {
  const { state, comparison, placesById } = facts;
  if (intent.topic === "nearest_bench") return nearestBench(intent, facts);
  if (intent.topic === "rest_settings") return {
    title: "Your rest settings",
    text: [
      `Your preferred maximum between planned rests is ${fmtLimit(state.limitFt)}.`,
      state.requireBackrest ? "You require a mapped backrest." : "Backrests are optional.",
      state.requireArmrests ? "You require mapped armrests." : "Armrests are optional.",
      `Picnic tables are ${state.allowPicnicTables ? "included" : "excluded"}.`,
    ].join(" "),
    action: { screen: "preferences", label: "Edit rest settings" },
  };
  if (intent.topic === "unsupported") return {
    title: "Try a walking question", text: "Ask about a bench near a campus landmark, the routes in this plan, or your rest settings.",
  };
  if (!comparison || !state.submitted || comparison.requestId !== state.submitted.requestId) return {
    title: "Compare a walk first", text: "Choose a start and destination, then find routes. I can explain their walking distances and planned rests once the comparison is ready.",
    action: { screen: "plan", label: "Open my plan" },
  };
  const candidates = [comparison.direct, ...(comparison.alternative ? [comparison.alternative] : [])];
  const models = candidates.map(candidate => routeCardModel(candidate, comparison.direct, placesById, prefsOf(state), new Set(state.previewWithout)));
  const pick = recommendRoute(models);
  const values = models.map(m => `${m.title} is ${fmtMiles(m.evaluation.analysis.totalMetres)} total, longest stretch ${fmtMiles(m.evaluation.analysis.longestMappedStretchMetres)}, ${m.countedStops} planned ${m.countedStops === 1 ? "rest" : "rests"}.`);
  return {
    title: "Your route comparison",
    text: [
      pick ? `${pick.title} is the shortest returned option within your ${fmtLimit(state.limitFt)} preference.` : "Every returned route has a stretch beyond your rest preference.",
      ...values, "Mapped seats are unconfirmed.",
      comparison.direct.route.source === "campus_paths" && "These routes use the downloaded campus paths.",
      !comparison.searchComplete && "The search is incomplete.", state.previewWithout.length > 0 && "Your stop preview is included.",
      requirementsChanged(state) && "Seat settings have changed since this search.",
    ].filter(Boolean).join(" "),
    action: { screen: "compare", label: "View route comparison" },
  };
}
