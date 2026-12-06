export interface Setup {
  placement: string;
  direction: "Left to right" | "Right to left" | null;
  orientation: "Landscape" | "Portrait" | null;
  context: string;
}
export interface CheckIn {
  id: string;
  title: string;
  /** Save/import timestamp; never inferred to be capture time. */
  createdAt: string;
  schemaVersion?: 2;
  /** Legacy setup choices may include old defaults; preserve them until reviewed. */
  setupNotesConfirmed?: boolean;
  recordedOn?: string | null;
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
  direction: null,
  orientation: null,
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
export function normalizeCheckIn(c: CheckIn): CheckIn {
  return {
    ...c,
    recordedOn: c.recordedOn || null,
    setupNotesConfirmed: c.setupNotesConfirmed ?? c.schemaVersion === 2,
    setup: { ...emptySetup, ...c.setup },
  };
}
export function validRecordedOn(value: string) {
  if (!/^\d{4}-\d{2}-\d{2}$/.test(value)) return false;
  const date = new Date(value + "T12:00:00Z");
  return (
    Number.isFinite(date.getTime()) && date.toISOString().slice(0, 10) === value
  );
}
export function formatRecordedOn(c: CheckIn) {
  return c.recordedOn && validRecordedOn(c.recordedOn)
    ? new Date(c.recordedOn + "T12:00:00").toLocaleDateString(undefined, {
        year: "numeric",
        month: "short",
        day: "numeric",
      })
    : "Unknown";
}
export function checkInDateSummary(c: CheckIn) {
  return `Recorded on: ${formatRecordedOn(c)} · Added on: ${new Date(c.createdAt).toLocaleDateString()}`;
}
export function setupDifferences(a: CheckIn, b: CheckIn) {
  const labels: Record<keyof Setup, string> = {
    placement: "Placement and lens note",
    direction: "Walking direction",
    orientation: "Orientation",
    context: "Footwear / aid / context note",
  };
  return (Object.keys(labels) as (keyof Setup)[]).map((key) => {
    const current = a.setup[key]?.trim() || null,
      reference = b.setup[key]?.trim() || null;
    return {
      key,
      label: labels[key],
      current: current || "Not recorded",
      reference: reference || "Not recorded",
      status:
        !current || !reference
          ? "unknown"
          : !normalizeCheckIn(a).setupNotesConfirmed ||
              !normalizeCheckIn(b).setupNotesConfirmed
            ? "unconfirmed"
            : current === reference
              ? "same"
              : "different",
    };
  });
}
export function comparisonMessage(a: CheckIn, b: CheckIn) {
  const fields = setupDifferences(a, b),
    changed = fields.filter((f) => f.status === "different").length,
    unknown = fields.filter((f) => f.status === "unknown").length,
    unconfirmed = fields.filter((f) => f.status === "unconfirmed").length;
  if (unconfirmed)
    return "Previously saved setup choices need confirmation before comparing them. They may include defaults from an earlier version.";
  if (changed)
    return `${changed} recorded setup difference${changed === 1 ? "" : "s"}${unknown ? `; ${unknown} field${unknown === 1 ? "" : "s"} not fully recorded` : ""}. These are your notes, not detected changes.`;
  if (unknown)
    return `No differences in the recorded fields; ${unknown} field${unknown === 1 ? " is" : "s are"} not fully recorded. Camera geometry has not been verified.`;
  return "Your setup notes match. Camera position and measurement accuracy have not been verified.";
}
export function rememberedMoment(c: CheckIn) {
  return c.bookmark !== null &&
    Number.isFinite(c.bookmark) &&
    c.bookmark >= 0 &&
    c.bookmark <= c.duration
    ? {
        time: c.bookmark,
        outsideSegment: c.bookmark < c.start || c.bookmark > c.end,
      }
    : null;
}
export function sourceTimeAtElapsed(
  c: CheckIn,
  elapsed: number,
  sharedDuration: number,
) {
  return (
    c.start +
    Math.max(
      0,
      Math.min(
        Math.max(0, sharedDuration),
        Number.isFinite(elapsed) ? elapsed : 0,
      ),
    )
  );
}
export function comparisonExport(current: CheckIn, reference?: CheckIn) {
  const section = (heading: string, c: CheckIn) =>
    [
      heading,
      c.title,
      `Recorded on (confirmed by you): ${formatRecordedOn(c)}`,
      `Added on: ${new Date(c.createdAt).toLocaleString(undefined, { dateStyle: "long", timeStyle: "short" })}`,
      `Selected section: ${c.start.toFixed(1)} to ${c.end.toFixed(1)} seconds`,
      `Phone placement: ${c.setup.placement || "Not noted"}`,
      `Orientation: ${c.setup.orientation || "Not recorded"}; direction: ${c.setup.direction || "Not recorded"}`,
      `Setup notes: ${normalizeCheckIn(c).setupNotesConfirmed ? "Confirmed by you; physical arrangement not verified" : "Previously saved; not yet confirmed and may include earlier defaults"}`,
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
      : current.referenceId
        ? "Reference recording unavailable on this device."
        : "No reference recording selected.",
  ].join("\n");
}
