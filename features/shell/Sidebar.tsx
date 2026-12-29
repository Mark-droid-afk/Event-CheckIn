"use client";
import { useCallback, useEffect, useLayoutEffect, useRef, useState } from "react";
import Link from "next/link";
import { usePathname } from "next/navigation";
import { useConfirm } from "@/features/ui/ConfirmProvider";
import { signOutWithWipe } from "@/features/auth/signOut";
import Icon from "@/features/ui/Icon";
import Brand from "@/features/ui/Brand";
import { useCurrentProfile } from "@/features/auth/ProfileContext";
import { avatarColor } from "@/features/auth/avatar";
import { useBadges } from "./Badges";
import { MEMBER_GROUPS, NAV_GROUPS, isActive, type Area } from "./nav";

type Props = { area: Area; collapsed: boolean; open: boolean; onClose: () => void };

export default function Sidebar({ area, collapsed, open, onClose }: Props) {
  const profile = useCurrentProfile();
  const path = usePathname();
  const confirm = useConfirm();
  const admin = profile.role === "admin";
  const staff = area === "staff";
  const isStaff = profile.role === "admin" || profile.role === "officer";
  const badges = useBadges();

  const nav = useRef<HTMLDivElement>(null);
  const [pill, setPill] = useState<{ y: number; h: number } | null>(null);
  const [ready, setReady] = useState(false);
  const [more, setMore] = useState(false); // menu items hidden below
  const hint = useCallback(() => {
    const el = nav.current;
    if (el) setMore(el.scrollHeight - el.scrollTop - el.clientHeight > 4);
  }, []);

  // moves the highlight to the active link
  const measure = useCallback(() => {
    const el = nav.current?.querySelector<HTMLElement>("a.on");
    setPill(el ? { y: el.offsetTop, h: el.offsetHeight } : null);
    hint();
  }, [hint]);
  useLayoutEffect(() => {
    measure();
  }, [measure, path, collapsed, admin, area]);
  useEffect(() => {
    const el = nav.current;
    if (!el) return;
    const ro = new ResizeObserver(measure);
    ro.observe(el);
    const frame = requestAnimationFrame(() => setReady(true));
    return () => {
      ro.disconnect();
      cancelAnimationFrame(frame);
    };
  }, [measure]);

  const signOut = async () => {
    if (
      await confirm({
        title: "Sign out?",
        message: "You will need to log in again to use the dashboard.",
        action: "Sign out",
      })
    )
      signOutWithWipe();
  };
  const name = profile.full_name || profile.email;

  return (
    <aside className={`ap-side ${collapsed ? "collapsed" : ""} ${open ? "open" : ""}`}>
      <div className="ap-side-top">
        <Brand size={36} href={staff ? "/dashboard" : "/member"} />
      </div>

      {/* a div, not a nav element, so the public site's navbar styles never touch it */}
      <div className="ap-nav" role="navigation" aria-label="Dashboard menu" ref={nav} onScroll={hint}>
        {pill && (
          <span
            className="ap-pill"
            aria-hidden="true"
            style={{ transform: `translateY(${pill.y}px)`, height: pill.h, transition: ready ? undefined : "none" }}
          />
        )}
        {(staff ? NAV_GROUPS : MEMBER_GROUPS).map((group) => {
          const items = group.items.filter((i) => !i.admin || admin);
          if (!items.length) return null;
          return (
            <div className="ap-group" key={group.title}>
              <p className="ap-group-title">{group.title}</p>
              {items.map((item) => {
                const count = (item.badges ?? []).reduce((sum, key) => sum + badges[key], 0);
                return (
                  <Link
                    key={item.href}
                    href={item.href}
                    title={item.label}
                    className={isActive(path, item.href) ? "on" : ""}
                    onClick={onClose}
                  >
                    <Icon name={item.icon} size={20} />
                    <span className="lbl">{item.label}</span>
                    {count > 0 && (
                      <em className="ap-badge" aria-label={`${count} waiting`}>
                        {count}
                      </em>
                    )}
                  </Link>
                );
              })}
            </div>
          );
        })}
      </div>

      <div className="ap-side-foot">
        {more && (
          <button
            type="button"
            className="ap-more"
            onClick={() => nav.current?.scrollBy({ top: 160, behavior: "smooth" })}
          >
            More below &#9662;
          </button>
        )}
        {isStaff && (
          <Link
            href={staff ? "/member" : "/dashboard"}
            className="ap-signout"
            title={staff ? "See the member pages" : "Back to the dashboard"}
            onClick={onClose}
          >
            <Icon name={staff ? "users" : "grid"} size={18} />
            <span className="lbl">{staff ? "Member view" : "Back to dashboard"}</span>
          </Link>
        )}

        <div className="ap-user">
          <span className="ap-avatar" aria-hidden="true" style={{ background: avatarColor(profile.avatar_color) }}>
            {name.charAt(0).toUpperCase()}
          </span>
          <div>
            <b>{name}</b>
            <small>{profile.role}</small>
          </div>
        </div>
        <button className="ap-signout" onClick={signOut} title="Sign out">
          <Icon name="logout" size={18} />
          <span className="lbl">Sign out</span>
        </button>
      </div>
    </aside>
  );
}
