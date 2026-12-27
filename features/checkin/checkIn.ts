import { db } from "@/lib/supabase";

export async function checkIn(eventId: string, token: string) {
  const { data, error } = await db.from("attendees").update({ checked_in_at: new Date().toISOString() })
    .eq("event_id", eventId).eq("token", token).is("checked_in_at", null).select("name");
  if (error) return "Could not check in. Check the code and connection.";
  return data.length ? `Admitted: ${data[0].name}` : "Already checked in, or not a ticket for this event.";
}

export async function undoCheckIn(attendeeId: string) {
  const { error } = await db.from("attendees").update({ checked_in_at: null }).eq("id", attendeeId).not("checked_in_at", "is", null);
  return !error;
}