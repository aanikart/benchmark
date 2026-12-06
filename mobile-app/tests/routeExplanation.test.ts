import { routeExplanation } from "../src/features/planner/routeExplanation";
import { routeCardModel } from "../src/features/planner/viewModel";
import { candidate, place, prefs } from "./fixtures";
const places = new Map([["seat", place({ id: "seat", backrest: "yes" })]]);
const direct = candidate([400], []),
  via = candidate([220, 230], ["seat"]);
const models = [direct, via].map((c) =>
  routeCardModel(c, direct, places, prefs(), new Set()),
);
const options = {
  preferenceMetres: prefs().maxStretchM,
  searchComplete: true,
  requirementsChanged: false,
  preview: false,
};
test("explains the preference-fitting detour rather than declaring the shorter over-limit route suitable", () => {
  expect(routeExplanation(models[1], models, options).reason).toContain(
    "shortest returned route within",
  );
  const over = routeExplanation(models[0], models, options);
  expect(over.reason).toContain("longer than your current rest preference");
  expect(over.stops).toContain("No rest stop is planned");
});
test("spoken explanation retains incomplete search, changed settings and preview limitations", () => {
  const e = routeExplanation(models[1], models, {
    ...options,
    searchComplete: false,
    requirementsChanged: true,
    preview: true,
  });
  expect(e.spoken).toContain("search is incomplete");
  expect(e.spoken).toContain("Seat settings changed");
  expect(e.spoken).toContain("temporary preview");
  expect(e.spoken).toContain("not your walking ability");
  expect(e.spoken).toContain("Mapped seats and access are unconfirmed");
});
