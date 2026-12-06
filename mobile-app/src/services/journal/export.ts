import { checkInDateSummary, type CheckIn } from "../checkins/types";
import { dateLabel, feelings, type WalkEntry } from "./types";
export function walkEntryExport(
  entry: WalkEntry,
  selectedCheckInIds: string[],
  checkIns: CheckIn[],
  planAvailable: boolean,
) {
  const selected = new Set(selectedCheckInIds);
  const lines = [
    "Benchmark — Personal walk entry",
    entry.title,
    `Walk date (confirmed by you): ${dateLabel(entry.walkDate)}`,
    `Entry added: ${new Date(entry.createdAt).toLocaleString()}`,
    entry.routeChanged
      ? "Route changed by you; saved geometry is not a record of the walk."
      : "Walk reported by you; location was not tracked.",
    entry.planId
      ? planAvailable
        ? "Linked saved plan: available on this device."
        : "Linked saved plan: source unavailable."
      : "No saved plan linked.",
    `How it felt: ${entry.feeling ? feelings[entry.feeling] : "Not recorded"}`,
    "",
    entry.note || "No walk observation added.",
  ];
  for (const id of entry.checkInIds.filter((id) => selected.has(id))) {
    const c = checkIns.find((c) => c.id === id);
    lines.push("", "RECORDING LINKED BY YOU");
    if (!c) {
      lines.push("Source unavailable.");
      continue;
    }
    lines.push(
      c.title,
      checkInDateSummary(c),
      c.note || "No recording observation added.",
      c.bookmark !== null
        ? `Bookmarked source moment: ${c.bookmark.toFixed(1)} seconds.`
        : "No bookmarked moment.",
    );
  }
  lines.push(
    "",
    "Self-reported context, not a gait measurement or evidence of a causal relationship.",
    "No videos, setup photos, or route geometry are included.",
  );
  return lines.join("\n");
}
