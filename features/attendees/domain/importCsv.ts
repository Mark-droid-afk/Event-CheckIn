import { RULES, check } from "@/lib/validation";
import type { CustomField } from "@/features/events/domain/event";
import type { NewAttendee } from "@/features/attendance/data/attendanceRepository";

/** Returns a clean attendee, or null if any value is not allowed. Keys of `row` are lowercase. */
function toAttendee(row: Record<string, string | undefined>, fields: CustomField[]): NewAttendee | null {
  const name = (row.name ?? "").trim();
  const section = (row.section ?? "").trim();
  if (check(name, RULES.name) || check(section, RULES.section)) return null;

  const extra: Record<string, string> = {};
  for (const f of fields) {
    const value = (row[f.label.toLowerCase()] ?? "").trim();
    if (!value) continue;
    if (f.options.length) {
      const match = f.options.find((o) => o.toLowerCase() === value.toLowerCase());
      if (!match) return null;
      extra[f.label] = match;
    } else {
      if (check(value, RULES.extra)) return null;
      extra[f.label] = value;
    }
  }
  return { name, section, extra };
}

const identity = (p: { name: string; section: string }) => `${p.name}|${p.section}`.toLowerCase();

export type ImportPreview = {
  valid: NewAttendee[];
  duplicates: NewAttendee[];
  invalid: { line: number; text: string }[];
};

/** Sorts CSV rows into new people, duplicates (same name and section) and rows that are not allowed. */
export function previewImport(
  rows: Record<string, string | undefined>[],
  fields: CustomField[],
  existing: { name: string; section: string }[],
): ImportPreview {
  const seen = new Set(existing.map(identity));
  const preview: ImportPreview = { valid: [], duplicates: [], invalid: [] };
  rows.forEach((row, i) => {
    const person = toAttendee(row, fields);
    if (!person) {
      preview.invalid.push({ line: i + 2, text: Object.values(row).join(", ").slice(0, 80) });
    } else if (seen.has(identity(person))) {
      preview.duplicates.push(person);
    } else {
      seen.add(identity(person));
      preview.valid.push(person);
    }
  });
  return preview;
}
