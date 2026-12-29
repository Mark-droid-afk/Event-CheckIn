"use client";
import { useCached } from "@/features/live/cache";
import { useCallback, useEffect, useState } from "react";
import { db } from "@/lib/supabase";
import { fetchAll } from "@/lib/fetchAll";
import { useCurrentProfile } from "@/features/auth/ProfileContext";
import { useLive } from "@/features/live/useLive";
import type { OverviewEvent, OverviewPerson } from "./domain";

type Raw = { events: OverviewEvent[]; people: OverviewPerson[]; feedback: number; officers: number };

export function useOverview() {
  const admin = useCurrentProfile().role === "admin";
  const [raw, setRaw] = useCached<Raw | null>("overview", null);
  const [error, setError] = useState(false);

  const load = useCallback(async () => {
    try {
      const [events, people, feedback, officers] = await Promise.all([
        fetchAll<OverviewEvent>((from, to) =>
          db.from("events").select("id,name,date,archived,category").order("id").range(from, to),
        ),
        fetchAll<OverviewPerson>((from, to) =>
          db.from("attendees").select("id,name,section,event_id,checked_in_at,status").order("id").range(from, to),
        ),
        db.from("feedback").select("id", { count: "exact", head: true }).eq("approved", false),
        admin
          ? db.from("profiles").select("id", { count: "exact", head: true }).eq("role", "pending")
          : Promise.resolve(null),
      ]);
      setRaw({ events, people, feedback: feedback.count ?? 0, officers: officers?.count ?? 0 });
      setError(false);
    } catch {
      setError(true);
    }
  }, [admin]);

  useEffect(() => {
    load();
  }, [load]);
  useLive(["events", "attendees", "feedback", "profiles"], load);

  return { raw, error };
}
