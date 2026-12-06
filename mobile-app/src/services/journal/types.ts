import { z } from "zod";
export const feelings = {
  comfortable: "Comfortable",
  "more-effort": "More effort than I wanted",
  mixed: "Mixed",
  "prefer-not-to-say": "Prefer not to say",
} as const;
export function localDate(date = new Date()) {
  return `${date.getFullYear()}-${String(date.getMonth() + 1).padStart(2, "0")}-${String(date.getDate()).padStart(2, "0")}`;
}
export function validCalendarDate(value: string) {
  if (!/^\d{4}-\d{2}-\d{2}$/.test(value) || value < "1900-01-01") return false;
  const d = new Date(`${value}T12:00:00`);
  return Number.isFinite(d.getTime()) && localDate(d) === value;
}
export function validWalkDate(value: string, today = localDate()) {
  return validCalendarDate(value) && value <= today;
}
export const walkEntrySchema = z
  .object({
    schemaVersion: z.literal(1),
    id: z.string().uuid(),
    revision: z.number().int().positive(),
    mutationId: z.string().uuid(),
    createdAt: z.string().datetime(),
    updatedAt: z.string().datetime(),
    deletedAt: z.string().datetime().nullable(),
    walkDate: z
      .string()
      .refine(validCalendarDate, "Enter a real calendar date (YYYY-MM-DD)."),
    confirmedTaken: z.literal(true),
    title: z.string().trim().min(1).max(120),
    planId: z.string().nullable(),
    planUpdatedAt: z.string().datetime().nullable(),
    routeChanged: z.boolean(),
    feeling: z
      .enum(["comfortable", "more-effort", "mixed", "prefer-not-to-say"])
      .nullable(),
    note: z.string().max(3000),
    checkInIds: z
      .array(z.string().min(1).max(200))
      .max(30)
      .refine((ids) => new Set(ids).size === ids.length),
  })
  .strict();
export type WalkEntry = z.infer<typeof walkEntrySchema>;
export type WalkEntryDraft = Pick<
  WalkEntry,
  | "id"
  | "walkDate"
  | "confirmedTaken"
  | "title"
  | "planId"
  | "planUpdatedAt"
  | "routeChanged"
  | "feeling"
  | "note"
  | "checkInIds"
>;
export const journalSnapshotSchema = z
  .object({
    schemaVersion: z.literal(1),
    entries: z
      .array(walkEntrySchema)
      .max(10000)
      .refine((es) => new Set(es.map((e) => e.id)).size === es.length),
  })
  .strict();
export type JournalSnapshot = z.infer<typeof journalSnapshotSchema>;
export function dateLabel(date: string) {
  return new Date(`${date}T12:00:00`).toLocaleDateString(undefined, {
    year: "numeric",
    month: "long",
    day: "numeric",
  });
}
