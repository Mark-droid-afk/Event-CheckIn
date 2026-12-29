"use client";
import { useCallback, useEffect, useLayoutEffect, useRef, useState } from "react";
import Link from "next/link";
import { usePathname } from "next/navigation";
import { db } from "@/lib/supabase";
import Brand from "@/features/ui/Brand";
import { useSession } from "@/features/auth/useSession";
import Search from "./Search";

const LINKS = [
  ["/", "Home"],
  ["/features", "Features"],
  ["/how-it-works", "How it works"],
  ["/event-types", "Event types"],
  ["/faq", "FAQ"],
  ["/about", "About us"],
];

export default function Navbar() {
  const session = useSession();
  const path = usePathname();
  const [open, setOpen] = useState(false);
  const box = useRef<HTMLDivElement>(null);
  const [pill, setPill] = useState<{ x: number; w: number; show: boolean } | null>(null);
  const [ready, setReady] = useState(false);

  // finds the active tab and moves the sliding highlight under it
  const measure = useCallback(() => {
    const a = box.current?.querySelector<HTMLElement>("a.active");
    setPill((prev) => (a ? { x: a.offsetLeft, w: a.offsetWidth, show: true } : prev ? { ...prev, show: false } : null));
  }, []);
  useLayoutEffect(() => {
    measure();
  }, [measure, path, session]);
  useEffect(() => {
    const el = box.current;
    if (!el) return;
    const ro = new ResizeObserver(measure);
    ro.observe(el);
    const t = requestAnimationFrame(() => setReady(true));
    return () => {
      ro.disconnect();
      cancelAnimationFrame(t);
    };
  }, [measure]);

  if (["/login", "/signup", "/forgot-password", "/reset-password"].includes(path)) return null;
  const links = session ? LINKS.filter(([href]) => href !== "/feedback") : LINKS;
  const signOut = async () => {
    await db.auth.signOut();
    window.dispatchEvent(new CustomEvent("wipe-go", { detail: "/" }));
  };

  return (
    <header className="topbar">
      <Brand />
      <button className="menu" aria-expanded={open} aria-controls="main-nav" onClick={() => setOpen(!open)}>
        {open ? "Close" : "Menu"}
      </button>
      <nav id="main-nav" className={open ? "open" : ""} onClick={() => setOpen(false)}>
        <div className="nav-links" ref={box}>
          {pill && (
            <span
              className="nav-pill"
              aria-hidden="true"
              style={{
                transform: `translateX(${pill.x}px)`,
                width: pill.w,
                opacity: pill.show ? 1 : 0,
                transition: ready ? undefined : "none",
              }}
            />
          )}
          {links.map(([href, label]) => (
            <Link key={href} href={href} className={path === href ? "active" : ""}>
              {label}
            </Link>
          ))}
        </div>
        <div className="nav-end">
          <Search signedIn={!!session} />
          {session ? (
            <button className="btn" onClick={signOut}>
              Sign out
            </button>
          ) : (
            <Link href="/login" className="btn">
              Sign in
            </Link>
          )}
        </div>
      </nav>
    </header>
  );
}
