"use client";
import { useCallback, useEffect, useRef, useState } from "react";
import { db } from "@/lib/supabase";
import { ACTIVE_EVENT, idleMinutes } from "./idle";

const KEY = "gp-active";
const WARN_MS = 60_000;

/**
 * Signs out after 15 to 30 minutes without activity in any tab, and warns one minute before.
 * Returns the seconds left while the warning should show.
 */
export function useIdleSignOut(enabled: boolean) {
  const [left, setLeft] = useState<number | null>(null);
  const memory = useRef(0);
  const warning = useRef(false);

  const stay = useCallback(() => {
    warning.current = false;
    setLeft(null);
    memory.current = Date.now();
    try {
      localStorage.setItem(KEY, String(memory.current));
    } catch {}
  }, []);

  useEffect(() => {
    if (!enabled) return;
    let dead = false;
    let timer: ReturnType<typeof setInterval> | undefined;
    const last = () => {
      try {
        return Math.max(memory.current, Number(localStorage.getItem(KEY)) || 0);
      } catch {
        return memory.current;
      }
    };
    // during the warning only the button counts, so a bumped desk does not hide it
    const touch = () => {
      if (!warning.current) stay();
    };
    const check = () => {
      const remaining = idleMinutes() * 60_000 - (Date.now() - last());
      if (remaining <= 0) {
        db.auth.signOut();
        return;
      }
      warning.current = remaining <= WARN_MS;
      setLeft(warning.current ? Math.ceil(remaining / 1000) : null);
    };
    const events = ["pointerdown", "pointermove", "keydown", "scroll", "touchstart", ACTIVE_EVENT];

    db.auth.getSession().then(({ data }) => {
      if (dead) return;
      // a fresh login counts as activity; a browser reopened hours later does not
      memory.current = Date.parse(data.session?.user.last_sign_in_at ?? "") || 0;
      if (!last()) stay();
      check();
      events.forEach((e) => window.addEventListener(e, touch, { passive: true, capture: true }));
      timer = setInterval(check, 1000);
    });
    return () => {
      dead = true;
      clearInterval(timer);
      events.forEach((e) => window.removeEventListener(e, touch, { capture: true }));
    };
  }, [enabled, stay]);

  return { left, stay };
}
