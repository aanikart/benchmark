import { answerLiveQuestion, answerWalkQuestion } from "../src/features/voice/answers";
import { joinRecording, pcmMono } from "../src/features/voice/pcm";
import { initialPlanner } from "../src/features/planner/PlannerContext";
import { quickQuestion, MAX_VOICE_BYTES } from "../shared/walkGuide";
import { place, candidate, prefs } from "./fixtures";
import type { Comparison } from "../shared/contracts";

const start = place({ id: "node/1", role: "landmark", kind: "cafe", name: "Example Café" });
const emptyBench = place({ id: "node/2", backrest: "unknown" });
const bench = place({ id: "node/3", backrest: "yes", armrest: "yes", displayCoordinate: [-122.1699, 37.4271] });
const places = [start, emptyBench, bench];
const facts = {
  state: initialPlanner, places, placesById: new Map(places.map(p => [p.id, p])), placeContext: new Map<string, string>(),
};

test("a follow-up about a specific bench does not replace it with a seat matching the question's feature", () => {
  const result = answerLiveQuestion({ ...quickQuestion("nearest_bench"), benchId: emptyBench.id, backrest: true, armrests: true }, facts);
  expect(result.title).toBe("That bench");
  expect(result.text).toContain("The backrest is unrecorded");
  expect(result.text).not.toContain("A backrest is mapped");
  expect(result.action).toBeUndefined();
  for (const benchId of ["deleted", start.id]) {
    expect(answerLiveQuestion({ ...quickQuestion("nearest_bench"), benchId }, facts).title).toBe("Seat unavailable");
  }
});

test("a voice landmark and seat feature use real catalog matches, without changing the start", () => {
  const intent = { ...quickQuestion("nearest_bench"), landmark: "Example Cafe", backrest: true };
  const draft = { ...facts.state, originId: "node/99" };
  const answer = answerWalkQuestion(intent, { ...facts, state: draft });
  expect(answer.action).toMatchObject({ screen: "place", id: bench.id, anchorId: start.id });
  expect(answer.text).toMatch(/straight line from Example Café/);
  expect(answer.text).toMatch(/availability.*unconfirmed/);
  expect(draft.originId).toBe("node/99");
});

test("the walk guide applies a standing armrest requirement even when the question does not repeat it", () => {
  const state = { ...initialPlanner, originId: start.id, requireArmrests: true };
  const constrained = { ...facts, state };
  const nearest = answerWalkQuestion(quickQuestion("nearest_bench"), constrained);
  expect(nearest.action).toMatchObject({ screen: "place", id: bench.id });
  expect(nearest.text).toContain("Armrests are mapped.");
  expect(answerWalkQuestion(quickQuestion("rest_settings"), constrained).text).toContain("You require mapped armrests.");
  expect(answerWalkQuestion(quickQuestion("rest_settings"), facts).text).toContain("Armrests are optional.");

  const comparison: Comparison = {
    direct: candidate([100], []), alternative: candidate([55, 55], [emptyBench.id]), searchComplete: true,
    requestId: "before-armrests", alternativeReason: null, providerCalls: 2, rejections: [], seatsConsidered: 1, catalogFetchedAt: "test",
  };
  const draft = { ...state, submitted: {
    revision: 1, requestId: comparison.requestId, originId: start.id, destinationId: bench.id, prefs: prefs(),
  } };
  const routes = answerWalkQuestion(quickQuestion("compare_routes"), { ...facts, state: draft, comparison });
  expect(routes.text).toContain("Every returned route");
  expect(routes.text).toContain("Seat settings have changed");
});

test("off-campus, ambiguous and missing landmarks never silently select a different start", () => {
  const intent = quickQuestion("nearest_bench");
  const duplicate = place({ ...start, id: "node/9" });
  for (const answer of [
    answerWalkQuestion(intent, facts),
    answerWalkQuestion({ ...intent, landmark: "Missing place" }, { ...facts, state: { ...initialPlanner, originId: start.id } }),
    answerWalkQuestion({ ...intent, landmark: start.name }, { ...facts, places: [...places, duplicate] }),
  ]) expect(answer.action?.screen).toBe("start");
});

test("route answers use the current comparison only and preserve incomplete-search and preview caveats", () => {
  const comparison: Comparison = {
    direct: candidate([100], []), alternative: candidate([55, 55], [bench.id]), searchComplete: false,
    requestId: "new", alternativeReason: null, providerCalls: 2, rejections: [], seatsConsidered: 1, catalogFetchedAt: "test",
  };
  const state = { ...initialPlanner, submitted: {
    revision: 1, requestId: "new", originId: start.id, destinationId: emptyBench.id, prefs: prefs(),
  } };
  const intent = quickQuestion("compare_routes");
  expect(answerWalkQuestion(intent, { ...facts, state, comparison: { ...comparison, requestId: "old" } }).action?.screen).toBe("plan");
  const full = answerWalkQuestion(intent, { ...facts, state, comparison });
  expect(full.text).toContain("shortest returned option");
  expect(full.text).toContain("search is incomplete");
  expect(full.action?.screen).toBe("compare");
  const preview = answerWalkQuestion(intent, { ...facts, state: { ...state, previewWithout: [bench.id] }, comparison });
  expect(preview.text).toContain("Every returned route");
  expect(preview.text).toContain("stop preview");
});

test("normalizes PCM channels and rate, caps memory sent, rejects silence and short captures", () => {
  expect([...pcmMono(new Int16Array([100, 50, 50, 0, 80, 20, 0, 0]), 48000, 2)]).toEqual([75, 50]);
  expect(() => joinRecording([new Int16Array(8)])).toThrow(/too short/);
  expect(() => joinRecording([new Int16Array(8000)])).toThrow(/silence/);
  expect(joinRecording([new Int16Array(MAX_VOICE_BYTES).fill(100)]).byteLength).toBe(MAX_VOICE_BYTES);
});
