import { db } from "@/lib/supabase";
import { unwrap } from "@/features/live/useQuery";
import type { EventRequest } from "./domain";

const COLS =
  "id,member_id,title,description,category,date,start_time,end_time,venue_id,venue_name,expected,photo_url,status,reply,event_id,created_at";

export const fetchRequests = () =>
  unwrap<EventRequest[]>(db.from("event_requests").select(COLS).order("created_at", { ascending: false }));
/** Officers see every row, so "mine" filters by the signed-in person. */
export const fetchMyRequests = (memberId: string) =>
  unwrap<EventRequest[]>(
    db.from("event_requests").select(COLS).eq("member_id", memberId).order("created_at", { ascending: false }),
  );
