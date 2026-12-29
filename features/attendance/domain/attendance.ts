import type { Attendee } from "@/lib/supabase";

export type CheckIn = { attendee_id: string; time_in: string; time_out: string | null };

/** An attendee as seen in ONE session: checked_in_at means "time in for this session". */
export type AttendeeRow = Attendee & { time_out: string | null; late: boolean };

export type ScanMode = "in" | "out";
export type ScanResult =
  | "in"
  | "out"
  | "already_in"
  | "already_out"
  | "not_in"
  | "waitlisted"
  | "unknown"
  | "error"
  | "not_registered"
  | "queued";
export type Tone = "ok" | "warn" | "bad";

/** Late means after the cutoff minute, in the device's local time. */
function isLate(timeIn: string, lateAfter: string | null) {
  if (!lateAfter) return false;
  const d = new Date(timeIn);
  const [h, m] = lateAfter.split(":").map(Number);
  return d.getHours() * 60 + d.getMinutes() > h * 60 + m;
}

export function toRows(attendees: Attendee[], checkins: CheckIn[], lateAfter: string | null): AttendeeRow[] {
  const byId = new Map(checkins.map((c) => [c.attendee_id, c]));
  return attendees.map((a) => {
    const c = byId.get(a.id);
    return {
      ...a,
      checked_in_at: c?.time_in ?? null,
      time_out: c?.time_out ?? null,
      late: c ? isLate(c.time_in, lateAfter) : false,
    };
  });
}

const MESSAGES: Record<ScanResult, [Tone, string]> = {
  in: ["ok", "Admitted"],
  out: ["ok", "Timed out"],
  already_in: ["warn", "Already checked in"],
  already_out: ["warn", "Already timed out"],
  not_in: ["warn", "Has not checked in yet"],
  waitlisted: ["bad", "On the waitlist"],
  unknown: ["bad", "Not a ticket for this event"],
  error: ["bad", "Could not save. Check the connection"],
  not_registered: ["bad", "Not registered for this event"],
  queued: ["warn", "Saved offline. It will sync later"],
};

export function describeScan(result: ScanResult, person: string | null) {
  const [tone, text] = MESSAGES[result];
  return { tone, text: person ? `${text}: ${person}` : text };
}
