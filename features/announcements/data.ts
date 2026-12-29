import { db } from "@/lib/supabase";
import { unwrap } from "@/features/live/useQuery";

export type Announcement = { id: string; title: string; body: string; pinned: boolean; created_at: string };
export const fetchAnnouncements = () =>
  unwrap<Announcement[]>(
    db
      .from("announcements")
      .select("id,title,body,pinned,created_at")
      .order("pinned", { ascending: false })
      .order("created_at", { ascending: false })
      .limit(100),
  );
