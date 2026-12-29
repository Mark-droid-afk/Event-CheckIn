"use client";
import { useEffect, useMemo, useRef, useState } from "react";
import Link from "next/link";
import { useRouter } from "next/navigation";
import { db, type EventRow } from "@/lib/supabase";
import { RULES, clean } from "@/lib/validation";
import Icon from "@/features/ui/Icon";
import { useCurrentProfile } from "@/features/auth/ProfileContext";
import { NAV_GROUPS, OVERVIEW_TABS, SUB_PAGES } from "./nav";

type Hit = { key: string; title: string; sub: string; href: string };
type Found = { events: Hit[]; people: Hit[] };
const EMPTY: Found = { events: [], people: [] };
type Person = { id: string; name: string; section: string; event_id: string };

/** Search box in the top bar: pages, events and attendees. Press Ctrl+K to jump to it. */
export default function GlobalSearch() {
  const admin = useCurrentProfile().role === "admin";
  const router = useRouter();
  const [text, setText] = useState("");
  const [open, setOpen] = useState(false);
  const [found, setFound] = useState<Found>(EMPTY);
  const [busy, setBusy] = useState(false);
  const box = useRef<HTMLDivElement>(null);
  const input = useRef<HTMLInputElement>(null);
  const q = text.trim();

  const pages = useMemo<Hit[]>(
    () =>
      [
        ...NAV_GROUPS.flatMap((g) => g.items),
        ...Object.entries(SUB_PAGES)
          .filter(([parent]) => parent.startsWith("/dashboard"))
          .flatMap(([, pages]) => pages),
        ...OVERVIEW_TABS.slice(1).map((t) => ({ href: `/dashboard?tab=${t.key}`, label: t.label, admin: false })),
        { href: "/dashboard/announcements", label: "Announcements", admin: false },
      ]
        .filter((i) => (!i.admin || admin) && q && i.label.toLowerCase().includes(q.toLowerCase()))
        .map((i) => ({ key: i.href, title: i.label, sub: "Page", href: i.href })),
    [q, admin],
  );

  const close = () => {
    setOpen(false);
    setText("");
  };

  useEffect(() => {
    const onKey = (e: KeyboardEvent) => {
      if ((e.ctrlKey || e.metaKey) && e.key.toLowerCase() === "k") {
        e.preventDefault();
        input.current?.focus();
        setOpen(true);
      }
    };
    const onDown = (e: MouseEvent) => {
      if (!box.current?.contains(e.target as Node)) setOpen(false);
    };
    window.addEventListener("keydown", onKey);
    document.addEventListener("mousedown", onDown);
    return () => {
      window.removeEventListener("keydown", onKey);
      document.removeEventListener("mousedown", onDown);
    };
  }, []);

  useEffect(() => {
    if (q.length < 2) {
      setFound(EMPTY);
      setBusy(false);
      return;
    }
    let stale = false;
    setBusy(true);
    const timer = setTimeout(async () => {
      const [ev, at] = await Promise.all([
        db.from("events").select("id,name,date").ilike("name", `%${q}%`).limit(5),
        db.from("attendees").select("id,name,section,event_id").ilike("name", `%${q}%`).limit(6),
      ]);
      const people = (at.data ?? []) as Person[];
      const ids = [...new Set(people.map((p) => p.event_id))];
      const names = new Map<string, string>();
      if (ids.length) {
        const rows = ((await db.from("events").select("id,name").in("id", ids)).data ?? []) as {
          id: string;
          name: string;
        }[];
        rows.forEach((e) => names.set(e.id, e.name));
      }
      if (stale) return;
      setFound({
        events: ((ev.data ?? []) as EventRow[]).map((e) => ({
          key: e.id,
          title: e.name,
          sub: e.date,
          href: `/dashboard/events/${e.id}`,
        })),
        people: people.map((p) => ({
          key: p.id,
          title: p.name,
          sub: `${p.section || "No section"} · ${names.get(p.event_id) ?? "Event"}`,
          href: `/dashboard/events/${p.event_id}#attendees`,
        })),
      });
      setBusy(false);
    }, 250);
    return () => {
      stale = true;
      clearTimeout(timer);
    };
  }, [q]);

  const first = pages[0] ?? found.events[0] ?? found.people[0];
  const nothing = !pages.length && !found.events.length && !found.people.length;
  const groups: [string, Hit[]][] = [
    ["Pages", pages],
    ["Events", found.events],
    ["Attendees", found.people],
  ];

  return (
    <div className="ap-searchbox" ref={box}>
      <Icon name="search" size={18} />
      <input
        ref={input}
        type="search"
        aria-label="Search GatePass"
        placeholder="Search events, people, pages"
        value={text}
        onFocus={() => setOpen(true)}
        onChange={(e) => {
          setText(clean(e.target.value, RULES.search));
          setOpen(true);
        }}
        onKeyDown={(e) => {
          if (e.key === "Escape") {
            close();
            input.current?.blur();
          }
          if (e.key === "Enter" && first) {
            router.push(first.href);
            close();
          }
        }}
      />
      <span className="ap-kbd" aria-hidden="true">
        Ctrl K
      </span>
      {open && q && (
        <div className="ap-results">
          {groups
            .filter(([, hits]) => hits.length)
            .map(([title, hits]) => (
              <div key={title}>
                <h4>{title}</h4>
                {hits.map((h) => (
                  <Link key={h.key} href={h.href} onClick={close}>
                    <b>{h.title}</b>
                    <small>{h.sub}</small>
                  </Link>
                ))}
              </div>
            ))}
          {nothing && <p>{busy || q.length < 2 ? "Searching..." : `No results for "${q}".`}</p>}
        </div>
      )}
    </div>
  );
}
