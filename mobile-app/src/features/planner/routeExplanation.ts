import { recommendRoute, type RouteCardModel } from "./viewModel";
import { fmtMiles, speakableDistances } from "../../services/units";

/** The same evaluated evidence supports visible and spoken explanations. */
export function routeExplanation(
  model: RouteCardModel,
  models: readonly RouteCardModel[],
  options: {
    preferenceMetres: number;
    searchComplete: boolean;
    requirementsChanged: boolean;
    preview: boolean;
  },
) {
  const a = model.evaluation.analysis;
  const recommended = recommendRoute(models);
  const reason =
    recommended?.id === model.id
      ? "This is the shortest returned route within your current rest preference."
      : a.withinMappedPreference
        ? "This route is within your current rest preference. Another returned route is shorter or tied in total distance."
        : "This route has a stretch longer than your current rest preference. Your settings have not changed.";
  const facts = `About ${fmtMiles(a.totalMetres)} in total. Its longest stretch without a planned rest is about ${fmtMiles(a.longestMappedStretchMetres)}; your preference is ${fmtMiles(options.preferenceMetres)}.`;
  const stops = model.countedStops
    ? `${model.countedStops} mapped rest ${model.countedStops === 1 ? "stop is" : "stops are"} included under your seat settings.`
    : "No rest stop is planned under your current seat settings.";
  const limits = [
    "Mapped seats and access are unconfirmed. These distances describe the plan, not your walking ability.",
    ...(!options.searchComplete
      ? ["The search is incomplete; other options may be missing."]
      : []),
    ...(options.requirementsChanged
      ? [
          "Seat settings changed after this search. Search again to look for other options.",
        ]
      : []),
    ...(options.preview
      ? ["This is a temporary preview with selected stops excluded."]
      : []),
  ];
  return {
    reason,
    facts,
    stops,
    limits,
    spoken: speakableDistances([model.title, reason, facts, stops, ...limits].join(" ")),
  };
}
