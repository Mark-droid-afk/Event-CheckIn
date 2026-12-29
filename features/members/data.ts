import { db } from "@/lib/supabase";
import { unwrap } from "@/features/live/useQuery";

export type Person = {
  id: string;
  email: string;
  full_name: string;
  organization: string;
  role: string;
  created_at: string;
};
export const fetchPeople = () =>
  unwrap<Person[]>(
    db
      .from("profiles")
      .select("id,email,full_name,organization,role,created_at")
      .order("created_at", { ascending: false }),
  );
export const personName = (people: Person[], id: string) => {
  const p = people.find((x) => x.id === id);
  return p ? p.full_name || p.email : "Someone";
};
