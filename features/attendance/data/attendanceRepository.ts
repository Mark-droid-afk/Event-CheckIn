import { db, type Attendee } from "@/lib/supabase";
import { fetchAll } from "@/lib/fetchAll";
import type { CheckIn, ScanMode, ScanResult } from "../domain/attendance";
import { isOffline, readQueue, writeQueue, type QueuedScan } from "@/features/checkin/offlineQueue";

export const fetchAttendees = (eventId: string) =>
  fetchAll<Attendee>((from, to) =>
    db.from("attendees").select().eq("event_id", eventId).order("name").order("id").range(from, to),
  );

export const fetchCheckIns = (sessionId: string) =>
  fetchAll<CheckIn>((from, to) =>
    db
      .from("checkins")
      .select("attendee_id,time_in,time_out")
      .eq("session_id", sessionId)
      .order("attendee_id")
      .range(from, to),
  );

type ScanRow = { result: ScanResult; person: string | null };

async function callScan(q: QueuedScan, at: string | null) {
  const args = { p_event: q.eventId, p_session: q.sessionId, p_code: q.code, p_mode: q.mode };
  const { data, error } = await db.rpc("scan_ticket", at ? { ...args, p_at: at } : args);
  return { row: (data as ScanRow[] | null)?.[0], error };
}

/** Without internet the scan is kept on this device and sent later with its real time. */
export async function scanTicket(eventId: string, sessionId: string, code: string, mode: ScanMode): Promise<ScanRow> {
  const scan = { eventId, sessionId, code, mode, at: new Date().toISOString() };
  const { row, error } = await callScan(scan, null);
  if (error && isOffline(error.message)) {
    writeQueue([...readQueue(), scan]);
    return { result: "queued", person: null };
  }
  return error || !row ? { result: "error", person: null } : row;
}

let syncing = false;
export async function syncQueue() {
  if (syncing) return;
  syncing = true;
  try {
    if (!(await db.auth.getSession()).data.session) return;
    for (let next = readQueue()[0]; next; next = readQueue()[0]) {
      const { error } = await callScan(next, next.at);
      if (error) break; // still offline or not allowed yet: keep it and try again later
      writeQueue(readQueue().slice(1));
    }
  } finally {
    syncing = false;
  }
}

export async function undoCheckIn(sessionId: string, attendeeId: string) {
  const { error } = await db.from("checkins").delete().eq("session_id", sessionId).eq("attendee_id", attendeeId);
  return !error;
}

export type NewAttendee = { name: string; section: string; extra: Record<string, string> };

/** The database puts people on the waitlist when the event is full. */
export async function addAttendees(eventId: string, people: NewAttendee[]) {
  const { data, error } = await db
    .from("attendees")
    .insert(people.map((p) => ({ ...p, event_id: eventId })))
    .select("token,status");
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
    const { error } = await db
      .from("attendees")
      .delete()
      .in("id", ids.slice(i, i + 100));
    if (error) return false;
  }
  return true;
}

export async function removeAllAttendees(eventId: string) {
  const { error } = await db.from("attendees").delete().eq("event_id", eventId);
  return !error;
}
