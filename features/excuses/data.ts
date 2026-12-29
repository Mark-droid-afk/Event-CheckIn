import { db } from "@/lib/supabase";
import { unwrap } from "@/features/live/useQuery";

export type Excuse = {
  id: string;
  member_id: string;
  event_id: string;
  reason: string;
  status: "pending" | "approved" | "declined";
  reply: string;
  created_at: string;
};
export const fetchExcuses = () =>
  unwrap<Excuse[]>(
    db
      .from("excuses")
      .select("id,member_id,event_id,reason,status,reply,created_at")
      .order("created_at", { ascending: false }),
  );
export const EXCUSE_CHIP = { pending: "pending", approved: "on", declined: "live-off" } as const;
