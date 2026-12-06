export interface Setup {
  placement: string;
  direction: "Left to right" | "Right to left";
  orientation: "Landscape" | "Portrait";
  context: string;
}
export interface CheckIn {
  id: string;
  title: string;
  createdAt: string;
  videoUri: string;
  photoUri: string | null;
  duration: number;
  start: number;
  end: number;
  referenceId: string | null;
  setup: Setup;
  note: string;
  bookmark: number | null;
}
export const emptySetup: Setup = {
  placement: "",
  direction: "Left to right",
  orientation: "Landscape",
  context: "",
};
export function segmentBounds(start: number, end: number, duration: number) {
  const d = Number.isFinite(duration) && duration > 0 ? duration : 0;
  const s = Math.min(
    Math.max(Number.isFinite(start) ? start : 0, 0),
    Math.max(0, d - 0.1),
  );
  return {
    start: s,
    end: Math.min(d, Math.max(s + 0.1, Number.isFinite(end) ? end : d)),
  };
}
export function comparisonMessage(a: CheckIn, b: CheckIn) {
  if (!a.duration || !b.duration)
    return "Clip-only review. Duration is unavailable; inspect the original recordings.";
  const changed = (Object.keys(a.setup) as (keyof Setup)[]).filter(
    (k) => a.setup[k] !== b.setup[k],
  );
  return changed.length
    ? "Your recorded conditions differ. Compare visually; a difference may come from the setup."
    : "Your setup notes match. Camera position and measurement accuracy have not been verified.";
}
export function comparisonExport(current: CheckIn, reference?: CheckIn) {
  const section = (heading: string, c: CheckIn) =>
    [
      heading,
      c.title,
      `Recorded: ${new Date(c.createdAt).toLocaleString(undefined, { dateStyle: "long", timeStyle: "short" })}`,
      `Selected section: ${c.start.toFixed(1)} to ${c.end.toFixed(1)} seconds`,
      `Phone placement: ${c.setup.placement || "Not noted"}`,
      `View: ${c.setup.orientation}; walking ${c.setup.direction.toLowerCase()}`,
      `Footwear, aid, or other context: ${c.setup.context || "Not noted"}`,
      "",
      "What I noticed or want to ask",
      c.note || "No observation added.",
      c.bookmark !== null
        ? `Bookmarked moment: ${c.bookmark.toFixed(1)} seconds`
        : "No bookmarked moment.",
    ].join("\n");
  return [
    "Benchmark - Personal walking observations",
    "Videos and setup photos are not included in this export.",
    "This is a personal visual record, without validated gait measurements or improvement claims.",
    "",
    section("THIS CHECK-IN", current),
    "",
    reference
      ? section("REFERENCE RECORDING", reference)
      : "No reference recording selected.",
  ].join("\n");
}
