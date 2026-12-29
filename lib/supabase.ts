import { createClient } from "@supabase/supabase-js";

export const db = createClient(process.env.NEXT_PUBLIC_SUPABASE_URL!, process.env.NEXT_PUBLIC_SUPABASE_ANON_KEY!);

export type Attendee = {
  id: string;
  name: string;
  section: string;
  token: string;
  checked_in_at: string | null;
  status: "registered" | "waitlisted";
  extra: Record<string, string>;
  member_id?: string | null;
};
export type EventRow = { id: string; name: string; date: string };
