import { db } from "@/lib/supabase";
import { fetchAll } from "@/lib/fetchAll";
import type { ReportAttendee, ReportEvent } from "../domain/compare";

export async function fetchReportData() {
  const [events, attendees] = await Promise.all([
    fetchAll<ReportEvent>((from, to) => db.from("events").select("id,name,date").order("id").range(from, to)),
    fetchAll<ReportAttendee>((from, to) =>
      db
        .from("attendees")
        .select("event_id,section,checked_in_at")
        .eq("status", "registered")
        .order("id")
        .range(from, to),
    ),
  ]);
  return { events, attendees };
}
