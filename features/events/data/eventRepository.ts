import { db } from "@/lib/supabase";
import type { EventDetail, Session } from "../domain/event";

type EventChanges = Partial<Omit<EventDetail, "id">>;

export async function fetchEvent(id: string): Promise<EventDetail | null> {
  const { data, error } = await db
    .from("events")
    .select(
      "id,name,date,capacity,archived,custom_fields,venue_id,description,category,organizer,start_time,end_time,open_to_members,end_date",
    )
    .eq("id", id)
    .maybeSingle();
  if (error) throw error;
  return data as EventDetail | null;
}

export async function updateEvent(id: string, changes: EventChanges) {
  const { error } = await db.from("events").update(changes).eq("id", id);
  return !error;
}

/** Like updateEvent, but hands back the database's reason when it says no. */
export async function saveEvent(id: string, changes: EventChanges) {
  const { error } = await db.from("events").update(changes).eq("id", id);
  return error?.message ?? "";
}

export async function fetchSessions(eventId: string): Promise<Session[]> {
  const { data, error } = await db
    .from("event_sessions")
    .select("id,name,late_after")
    .eq("event_id", eventId)
    .order("created_at");
  if (error) throw error;
  return data as Session[];
}

export async function addSession(eventId: string, name: string, lateAfter: string | null) {
  const { error } = await db.from("event_sessions").insert({ event_id: eventId, name, late_after: lateAfter });
  return !error;
}

export async function updateSession(id: string, changes: Partial<Omit<Session, "id">>) {
  const { error } = await db.from("event_sessions").update(changes).eq("id", id);
  return !error;
}

export async function removeSession(id: string) {
  const { error } = await db.from("event_sessions").delete().eq("id", id);
  return !error;
}

export async function removeEvent(id: string) {
  const { error } = await db.from("events").delete().eq("id", id);
  return !error;
}
