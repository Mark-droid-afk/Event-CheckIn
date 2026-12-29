import { db, type Attendee } from "@/lib/supabase";
import { fetchAll } from "@/lib/fetchAll";
import type { CheckIn, ScanMode, ScanResult } from "../domain/attendance";

export const fetchAttendees = (eventId: string) =>
  fetchAll<Attendee>((from, to) => db.from("attendees").select().eq("event_id", eventId).order("name").order("id").range(from, to));

export const fetchCheckIns = (sessionId: string) =>
  fetchAll<CheckIn>((from, to) =>
    db.from("checkins").select("attendee_id,time_in,time_out").eq("session_id", sessionId).order("attendee_id").range(from, to));

/** Calls `onChange` as soon as another device changes attendance. Returns a function that stops listening. */
export function watchAttendance(eventId: string, onChange: () => void) {
  const channel = db.channel(`event-${eventId}-${crypto.randomUUID()}`)
    .on("postgres_changes", { event: "*", schema: "public", table: "attendees", filter: `event_id=eq.${eventId}` }, onChange)
    .on("postgres_changes", { event: "*", schema: "public", table: "checkins" }, onChange)
    .subscribe();
  return () => { db.removeChannel(channel); };
}

export async function scanTicket(eventId: string, sessionId: string, code: string, mode: ScanMode) {
  const { data, error } = await db.rpc("scan_ticket", { p_event: eventId, p_session: sessionId, p_code: code, p_mode: mode });
  const row = (data as { result: ScanResult; person: string | null }[] | null)?.[0];
  return error || !row ? { result: "error" as ScanResult, person: null } : row;
}

export async function undoCheckIn(sessionId: string, attendeeId: string) {
  const { error } = await db.from("checkins").delete().eq("session_id", sessionId).eq("attendee_id", attendeeId);
  return !error;
}

export type NewAttendee = { name: string; section: string; extra: Record<string, string> };

/** The database puts people on the waitlist when the event is full. */
export async function addAttendees(eventId: string, people: NewAttendee[]) {
  const { data, error } = await db.from("attendees").insert(people.map(p => ({ ...p, event_id: eventId }))).select("token,status");
  return { added: (data ?? []) as Pick<Attendee, "token" | "status">[], error: error?.message };
}

export async function promoteAttendee(attendeeId: string) {
  const { error } = await db.from("attendees").update({ status: "registered" }).eq("id", attendeeId);
  if (!error) return "";
  return error.message.includes("EVENT_FULL") ? "The event is still full." : "Could not move them off the waitlist.";
}

/** A lost ticket gets a new code, so the old QR stops working. */
export async function resetTicket(attendeeId: string) {
  const { error } = await db.from("attendees").update({ token: crypto.randomUUID() }).eq("id", attendeeId);
  return !error;
}

export async function removeAttendees(ids: string[]) {
  for (let i = 0; i < ids.length; i += 100) {
    const { error } = await db.from("attendees").delete().in("id", ids.slice(i, i + 100));
    if (error) return false;
  }
  return true;
}

export async function removeAllAttendees(eventId: string) {
  const { error } = await db.from("attendees").delete().eq("event_id", eventId);
  return !error;
}
