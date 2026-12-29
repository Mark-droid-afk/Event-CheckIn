"use client";
import { useEffect, useState } from "react";
import { db, type EventRow } from "@/lib/supabase";
import { useCurrentProfile } from "@/features/auth/ProfileContext";
import type { Point } from "./charts";

type RecentRow = { id: string; name: string; event_id: string; checked_in_at: string };
export type Recent = { id: string; name: string; at: string; event: string };
export type Overview = {
  events: EventRow[];
  registered: number;
  checkedIn: number;
  recent: Recent[];
  week: Point[];
  feedbackWaiting: number;
  officersPending: number;
};

const DAY = 86_400_000;
const dayKey = (d: Date) => d.toLocaleDateString("en-CA");

/** Counts check-ins for each of the last 7 days, oldest first. */
function lastWeek(stamps: string[]): Point[] {
  const days = Array.from({ length: 7 }, (_, i) => {
    const d = new Date(Date.now() - (6 - i) * DAY);
    return { key: dayKey(d), label: d.toLocaleDateString(undefined, { weekday: "short" }), value: 0 };
  });
  for (const s of stamps) {
    const bucket = days.find(d => d.key === dayKey(new Date(s)));
    if (bucket) bucket.value++;
  }
  return days.map(({ label, value }) => ({ label, value }));
}

export function useOverview() {
  const admin = useCurrentProfile().role === "admin";
  const [data, setData] = useState<Overview | null>(null);
  const [error, setError] = useState(false);

  useEffect(() => {
    let stale = false;
    (async () => {
      const since = new Date(Date.now() - 7 * DAY).toISOString();
      const [events, registered, checkedIn, recent, week, feedback, officers] = await Promise.all([
        db.from("events").select("id,name,date").order("date", { ascending: false }).limit(50),
        db.from("attendees").select("id", { count: "exact", head: true }).eq("status", "registered"),
        db.from("attendees").select("id", { count: "exact", head: true }).not("checked_in_at", "is", null),
        db.from("attendees").select("id,name,event_id,checked_in_at").not("checked_in_at", "is", null).order("checked_in_at", { ascending: false }).limit(6),
        db.from("attendees").select("checked_in_at").gte("checked_in_at", since).limit(5000),
        db.from("feedback").select("id", { count: "exact", head: true }).eq("approved", false),
        admin ? db.from("profiles").select("id", { count: "exact", head: true }).eq("role", "pending") : Promise.resolve(null),
      ]);
      if (stale) return;
      if (events.error || registered.error || checkedIn.error) return setError(true);

      const eventRows = (events.data ?? []) as EventRow[];
      const names = new Map(eventRows.map(e => [e.id, e.name]));
      setData({
        events: eventRows,
        registered: registered.count ?? 0,
        checkedIn: checkedIn.count ?? 0,
        recent: ((recent.data ?? []) as RecentRow[]).map(r => ({ id: r.id, name: r.name, at: r.checked_in_at, event: names.get(r.event_id) ?? "Event" })),
        week: lastWeek(((week.data ?? []) as { checked_in_at: string }[]).map(r => r.checked_in_at)),
        feedbackWaiting: feedback.count ?? 0,
        officersPending: officers?.count ?? 0,
      });
    })();
    return () => { stale = true; };
  }, [admin]);

  return { data, error };
}