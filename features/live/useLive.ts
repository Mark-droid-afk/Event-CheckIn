"use client";
import { useEffect, useRef } from "react";
import { db } from "@/lib/supabase";

/**
 * Calls `reload` whenever one of the tables changes, so pages never need a manual refresh.
 * A slow timer and "came back to this tab" cover a dropped connection.
 */
export function useLive(tables: string[], reload: () => void, everyMs = 30_000) {
  const latest = useRef(reload);
  latest.current = reload;
  const key = tables.join(",");

  useEffect(() => {
    let wait: ReturnType<typeof setTimeout> | undefined;
    const soon = () => {
      clearTimeout(wait); // one reload for a burst of changes
      wait = setTimeout(() => latest.current(), 300);
    };
    const channel = db.channel(`live-${crypto.randomUUID()}`);
    for (const table of key.split(",")) channel.on("postgres_changes", { event: "*", schema: "public", table }, soon);
    channel.subscribe();

    const timer = setInterval(() => {
      if (!document.hidden) latest.current();
    }, everyMs);
    window.addEventListener("focus", soon);
    return () => {
      clearTimeout(wait);
      clearInterval(timer);
      window.removeEventListener("focus", soon);
      db.removeChannel(channel);
    };
  }, [key, everyMs]);
}
