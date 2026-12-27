import { RULES, check } from "@/lib/validation";
import type { CustomField } from "@/features/events/domain/event";
import type { NewAttendee } from "@/features/attendance/data/attendanceRepository";

/** Returns a clean attendee, or null if any value is not allowed. Keys of `row` are lowercase. */
export function toAttendee(row: Record<string, string | undefined>, fields: CustomField[]): NewAttendee | null {
  const name = (row.name ?? "").trim();
  const section = (row.section ?? "").trim();
  if (check(name, RULES.name) || check(section, RULES.section)) return null;

  const extra: Record<string, string> = {};
  for (const f of fields) {
    const value = (row[f.label.toLowerCase()] ?? "").trim();
    if (!value) continue;
    if (f.options.length) {
      const match = f.options.find(o => o.toLowerCase() === value.toLowerCase());
      if (!match) return null;
      extra[f.label] = match;
    } else {
      if (value.length > 60) return null;
      extra[f.label] = value;
    }
  }
  return { name, section, extra };
}