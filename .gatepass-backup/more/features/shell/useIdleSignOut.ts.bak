"use client";
import { useEffect } from "react";
import { db } from "@/lib/supabase";

const LIMIT_MS = 30 * 60 * 1000;
const KEY = "gp-active";

/** Signs out after 30 minutes without any activity in any tab. */
export function useIdleSignOut(enabled: boolean) {
  useEffect(() => {
    if (!enabled) return;
    let memory = Date.now();
    const touch = () => {
      memory = Date.now();
      try { localStorage.setItem(KEY, String(memory)); } catch {}
    };
    const last = () => {
      try { return Math.max(memory, Number(localStorage.getItem(KEY)) || 0); } catch { return memory; }
    };
    const events = ["pointerdown", "keydown", "scroll"];
    touch();
    events.forEach(e => window.addEventListener(e, touch, { passive: true }));
    const timer = setInterval(() => { if (Date.now() - last() > LIMIT_MS) db.auth.signOut(); }, 30_000);
    return () => {
      clearInterval(timer);
      events.forEach(e => window.removeEventListener(e, touch));
    };
  }, [enabled]);
}
