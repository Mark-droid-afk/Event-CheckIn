"use client";
import { createContext, useContext, useEffect, useState } from "react";
import { db } from "@/lib/supabase";
import { useLive } from "@/features/live/useLive";
import { useCurrentProfile } from "@/features/auth/ProfileContext";
import type { BadgeKey } from "./nav";

type Counts = Record<BadgeKey, number>;
const NONE: Counts = { feedback: 0, officers: 0, requests: 0, excuses: 0 };
const BadgeContext = createContext<Counts>(NONE);

/** How many things are waiting, for the menu and page buttons. */
export const useBadges = () => useContext(BadgeContext);

/** Loads the counts once for the whole shell. Pages ask for a refresh with the "gp:badges" event. */
export function BadgeProvider({ enabled, children }: { enabled: boolean; children: React.ReactNode }) {
  const admin = useCurrentProfile().role === "admin";
  const [counts, setCounts] = useState(NONE);
  const [tick, setTick] = useState(0);
  useLive(["feedback", "profiles", "event_requests", "excuses"], () => setTick((t) => t + 1));
  useEffect(() => {
    const refresh = () => setTick((t) => t + 1);
    window.addEventListener("gp:badges", refresh);
    return () => window.removeEventListener("gp:badges", refresh);
  }, []);
  useEffect(() => {
    if (!enabled) return;
    let stale = false;
    (async () => {
      const waiting = (table: string) =>
        db.from(table).select("id", { count: "exact", head: true }).eq("status", "pending");
      const [requests, excuses, feedback, officers] = await Promise.all([
        waiting("event_requests"),
        waiting("excuses"),
        db.from("feedback").select("id", { count: "exact", head: true }).eq("approved", false),
        admin
          ? db.from("profiles").select("id", { count: "exact", head: true }).eq("role", "pending")
          : Promise.resolve(null),
      ]);
      if (!stale)
        setCounts({
          feedback: feedback.count ?? 0,
          officers: officers?.count ?? 0,
          requests: requests.count ?? 0,
          excuses: excuses.count ?? 0,
        });
    })();
    return () => {
      stale = true;
    };
  }, [enabled, admin, tick]);
  return <BadgeContext.Provider value={enabled ? counts : NONE}>{children}</BadgeContext.Provider>;
}
