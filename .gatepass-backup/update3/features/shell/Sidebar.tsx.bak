"use client";
import { useCallback, useEffect, useLayoutEffect, useRef, useState } from "react";
import Link from "next/link";
import { usePathname, useRouter } from "next/navigation";
import { db } from "@/lib/supabase";
import Icon from "@/features/ui/Icon";
import Brand from "@/features/ui/Brand";
import { useCurrentProfile } from "@/features/auth/ProfileContext";
import { avatarColor } from "@/features/auth/avatar";
import { NAV_GROUPS, isActive, type BadgeKey } from "./nav";

type Counts = Record<BadgeKey, number>;

/** Small counters next to Feedback and Officers. Pages ask for a refresh with the "gp:badges" event. */
function useBadges(admin: boolean, path: string): Counts {
  const [counts, setCounts] = useState<Counts>({ feedback: 0, officers: 0 });
  const [tick, setTick] = useState(0);
  useEffect(() => {
    const on = () => setTick(t => t + 1);
    window.addEventListener("gp:badges", on);
    return () => window.removeEventListener("gp:badges", on);
  }, []);
  useEffect(() => {
    let stale = false;
    (async () => {
      const feedback = await db.from("feedback").select("id", { count: "exact", head: true }).eq("approved", false);
      const officers = admin ? await db.from("profiles").select("id", { count: "exact", head: true }).eq("role", "pending") : null;
      if (!stale) setCounts({ feedback: feedback.count ?? 0, officers: officers?.count ?? 0 });
    })();
    return () => { stale = true; };
  }, [admin, path, tick]);
  return counts;
}

type Props = { collapsed: boolean; open: boolean; onClose: () => void };

export default function Sidebar({ collapsed, open, onClose }: Props) {
  const profile = useCurrentProfile();
  const path = usePathname();
  const router = useRouter();
  const admin = profile.role === "admin";
  const badges = useBadges(admin, path);

  const nav = useRef<HTMLDivElement>(null);
  const [pill, setPill] = useState<{ y: number; h: number } | null>(null);
  const [ready, setReady] = useState(false);

  // moves the highlight to the active link
  const measure = useCallback(() => {
    const el = nav.current?.querySelector<HTMLElement>("a.on");
    setPill(el ? { y: el.offsetTop, h: el.offsetHeight } : null);
  }, []);
  useLayoutEffect(() => { measure(); }, [measure, path, collapsed, admin]);
  useEffect(() => {
    const el = nav.current;
    if (!el) return;
    const ro = new ResizeObserver(measure);
    ro.observe(el);
    const frame = requestAnimationFrame(() => setReady(true));
    return () => { ro.disconnect(); cancelAnimationFrame(frame); };
  }, [measure]);

  const signOut = async () => { await db.auth.signOut(); router.replace("/"); };
  const name = profile.full_name || profile.email;

  return (
    <aside className={`ap-side ${collapsed ? "collapsed" : ""} ${open ? "open" : ""}`}>
      <div className="ap-side-top"><Brand size={36} href="/dashboard" /></div>

      {/* a div, not a nav element, so the public site's navbar styles never touch it */}
      <div className="ap-nav" role="navigation" aria-label="Dashboard menu" ref={nav}>
        {pill && <span className="ap-pill" aria-hidden="true" style={{ transform: `translateY(${pill.y}px)`, height: pill.h, transition: ready ? undefined : "none" }} />}
        {NAV_GROUPS.map(group => {
          const items = group.items.filter(i => !i.admin || admin);
          if (!items.length) return null;
          return (
            <div className="ap-group" key={group.title}>
              <p className="ap-group-title">{group.title}</p>
              {items.map(item => {
                const count = item.badge ? badges[item.badge] : 0;
                return (
                  <Link key={item.href} href={item.href} title={item.label} className={isActive(path, item.href) ? "on" : ""} onClick={onClose}>
                    <Icon name={item.icon} size={20} />
                    <span className="lbl">{item.label}</span>
                    {count > 0 && <em className="ap-badge" aria-label={`${count} waiting`}>{count}</em>}
                  </Link>
                );
              })}
            </div>
          );
        })}
      </div>

      <div className="ap-user">
        <span className="ap-avatar" aria-hidden="true" style={{ background: avatarColor(profile.avatar_color) }}>{name.charAt(0).toUpperCase()}</span>
        <div><b>{name}</b><small>{profile.role}</small></div>
      </div>
      <button className="ap-signout" onClick={signOut} title="Sign out"><Icon name="logout" size={18} /><span className="lbl">Sign out</span></button>
    </aside>
  );
}