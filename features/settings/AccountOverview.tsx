"use client";
import { useCached } from "@/features/live/cache";
import { useCallback, useEffect } from "react";
import { db } from "@/lib/supabase";
import Stat from "@/features/dashboard/Stat";
import { useLive } from "@/features/live/useLive";

/** Numbers about the workspace, shown under your profile. */
export default function AccountOverview() {
  const [counts, setCounts] = useCached("account-counts", { events: 0, people: 0, present: 0 });

  const load = useCallback(async () => {
    const head = { count: "exact" as const, head: true };
    const [events, people, present] = await Promise.all([
      db.from("events").select("id", head),
      db.from("attendees").select("id", head),
      db.from("attendees").select("id", head).not("checked_in_at", "is", null),
    ]);
    setCounts({ events: events.count ?? 0, people: people.count ?? 0, present: present.count ?? 0 });
  }, []);
  useEffect(() => {
    load();
  }, [load]);
  useLive(["events", "attendees"], load);

  return (
    <div className="ap-stats">
      <Stat value={counts.events} label="Events" accent="var(--cyan)" />
      <Stat value={counts.people} label="People" />
      <Stat value={counts.present} label="Check-ins" accent="var(--coral)" />
      <Stat
        value={`${counts.people ? Math.round((counts.present / counts.people) * 100) : 0}%`}
        label="Attendance"
        accent="#ffe08a"
      />
    </div>
  );
}
