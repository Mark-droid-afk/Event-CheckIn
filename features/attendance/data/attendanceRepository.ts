import { db, type Attendee } from "@/lib/supabase";
import type { CheckIn, ScanMode, ScanResult } from "../domain/attendance";

export async function fetchAttendees(eventId: string): Promise<Attendee[]> {
  const { data, error } = await db.from("attendees").select().eq("event_id", eventId).order("name");
  if (error) throw error;
  return data as Attendee[];
}

export async function fetchCheckIns(sessionId: string): Promise<CheckIn[]> {
  const { data, error } = await db.from("checkins").select("attendee_id,time_in,time_out").eq("session_id", sessionId);
  if (error) throw error;
  return data as CheckIn[];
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