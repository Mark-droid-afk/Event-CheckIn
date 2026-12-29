import type { SupabaseClient } from "@supabase/supabase-js";
import { fetchAll } from "@/lib/fetchAll";
import type { InsightEvent, InsightExcuse, InsightSeat, Records } from "./domain";

/** Reads what the calculations need, with whatever database client (and permissions) it is given. */
export async function fetchRecords(db: SupabaseClient): Promise<Records> {
  const [events, seats, excused] = await Promise.all([
    fetchAll<InsightEvent>((a, b) =>
      db.from("events").select("id,name,date,end_date,category").order("id").range(a, b),
    ),
    fetchAll<InsightSeat>((a, b) =>
      db
        .from("attendees")
        .select("event_id,name,section,checked_in_at,member_id")
        .eq("status", "registered")
        .order("id")
        .range(a, b),
    ),
    fetchAll<InsightExcuse>((a, b) =>
      db.from("excuses").select("event_id,member_id").eq("status", "approved").order("id").range(a, b),
    ),
  ]);
  return { events, seats, excused };
}
