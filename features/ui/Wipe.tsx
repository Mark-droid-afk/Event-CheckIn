"use client";
import { useEffect, useRef, useState } from "react";
import { usePathname, useRouter } from "next/navigation";
import Image from "next/image";

type Dir = "ltr" | "rtl" | "up" | "down";

const AUTH = ["/login", "/signup", "/forgot-password", "/reset-password"];

// Auth to auth wipes sideways: right-to-left into login, left-to-right otherwise
const side = (from: string, to: string): Dir | null =>
  AUTH.includes(from) && AUTH.includes(to) ? (to === "/login" ? "rtl" : "ltr") : null;

export default function Wipe() {
  const router = useRouter();
  const path = usePathname();
  const [phase, setPhase] = useState<"idle" | "cover" | "reveal">("idle");
  const [dir, setDir] = useState<Dir>("ltr");
  const busy = useRef(false);
  const timers = useRef<ReturnType<typeof setTimeout>[]>([]);

  const later = (fn: () => void, ms: number) => {
    timers.current.push(setTimeout(fn, ms));
  };
  const clear = () => {
    timers.current.forEach(clearTimeout);
    timers.current = [];
  };

  const finish = () => {
    clear();
    setPhase("reveal");
    later(() => {
      setPhase("idle");
      busy.current = false;
    }, 750);
  };

  const go = (href: string, d: Dir, before?: () => Promise<unknown>) => {
    if (busy.current) return;
    if (window.matchMedia("(prefers-reduced-motion: reduce)").matches)
      return void Promise.resolve(before?.()).finally(() => router.push(href));
    busy.current = true;
    clear();
    setDir(d);
    setPhase("cover");
    later(() => {
      Promise.resolve(before?.()).finally(() => router.push(href));
    }, 600); // both color layers have covered the screen
    later(() => {
      if (busy.current) finish();
    }, 3500);
  };

  useEffect(() => {
    if (busy.current) finish();
  }, [path]);

  useEffect(() => {
    const onGo = (e: Event) => {
      const d = (e as CustomEvent<string | { href: string; dir: Dir; before?: () => Promise<unknown> }>).detail;
      const href = typeof d === "string" ? d : d.href;
      const to = new URL(href, window.location.href).pathname;
      const s = side(window.location.pathname, to);
      if (s && to !== window.location.pathname) return go(href, s);
      if (typeof d === "string") return router.push(d);
      go(d.href, d.dir, d.before);
    };

    const onClick = (e: MouseEvent) => {
      if (e.defaultPrevented || e.button !== 0 || e.metaKey || e.ctrlKey || e.shiftKey || e.altKey) return;
      const a = (e.target as Element).closest?.("a");
      if (!a || a.target === "_blank" || a.hasAttribute("download")) return;
      const url = new URL(a.href, window.location.href);
      const from = window.location.pathname,
        to = url.pathname;
      if (url.origin !== window.location.origin || from === to) return;
      const toAuth = AUTH.includes(to),
        s = side(from, to);
      if (!s && toAuth === AUTH.includes(from)) return;
      const d: Dir = s ?? (toAuth ? "up" : "down");
      e.preventDefault();
      e.stopPropagation();
      go(url.pathname + url.search, d);
    };

    window.addEventListener("wipe-go", onGo);
    document.addEventListener("click", onClick, true);
    return () => {
      window.removeEventListener("wipe-go", onGo);
      document.removeEventListener("click", onClick, true);
    };
  }, []);

  return (
    <div className={`wipe ${dir} ${phase === "idle" ? "" : `on ${phase}`}`} aria-hidden="true">
      <i className="a" />
      <i className="b">
        <Image src="/logo.png" alt="" width={120} height={120} />
      </i>
    </div>
  );
}
