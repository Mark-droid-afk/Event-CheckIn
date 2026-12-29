"use client";
import { useCached } from "@/features/live/cache";
import { useCallback, useEffect, useMemo, useState } from "react";
import Link from "next/link";
import { db, type EventRow } from "@/lib/supabase";
import { RULES, clean } from "@/lib/validation";
import { timeRange } from "@/lib/format";
import NewEventModal from "./NewEventModal";
import Icon from "@/features/ui/Icon";
import PageHead from "@/features/shell/PageHead";
import { ListSkeleton } from "@/features/shell/Skeleton";
import StatusChip from "./StatusChip";
import Stat from "@/features/dashboard/Stat";
import { BarChart } from "@/features/dashboard/charts";
import { useLive } from "@/features/live/useLive";
import { dayParts, eventStatus, type EventStatus } from "./status";

type Counts = Record<string, { total: number; present: number }>;
type Filter = "all" | EventStatus | "archived";
type ListedEvent = EventRow & {
  end_date: string | null;
  archived: boolean;
  start_time: string | null;
  end_time: string | null;
  category: string;
  venues: { name: string } | null;
};
const FILTERS: [Filter, string][] = [
  ["all", "All"],
  ["live", "Today"],
  ["upcoming", "Upcoming"],
  ["finished", "Finished"],
  ["archived", "Archived"],
];

export default function EventList() {
  const [q, setQ] = useState("");
  const [sort, setSort] = useState("latest");
  const [events, setEvents] = useCached<ListedEvent[] | null>("events:events", null);
  const [counts, setCounts] = useCached<Counts>("events:counts", {});
  const [filter, setFilter] = useState<Filter>("all");
  const [creating, setCreating] = useState(false);
  const [failed, setFailed] = useState(false);

  const load = useCallback(async () => {
    const [ev, att] = await Promise.all([
      db
        .from("events")
        .select("id,name,date,archived,end_date,start_time,end_time,category,venues(name)")
        .order("date", { ascending: false }),
      db.from("attendees").select("event_id,checked_in_at").eq("status", "registered").limit(5000),
    ]);
    setFailed(!!ev.error);
    if (ev.error) return setEvents([]);
    const next: Counts = {};
    for (const a of (att.data ?? []) as { event_id: string; checked_in_at: string | null }[]) {
      const c = (next[a.event_id] ??= { total: 0, present: 0 });
      c.total++;
      if (a.checked_in_at) c.present++;
    }
    setCounts(next);
    setEvents((ev.data ?? []) as unknown as ListedEvent[]);
  }, []);
  useEffect(() => {
    load();
  }, [load]);
  useLive(["events", "attendees"], load);

  const shown = useMemo(
    () =>
      (events ?? [])
        .filter((e) =>
          filter === "archived"
            ? e.archived
            : !e.archived && (filter === "all" || eventStatus(e.date, undefined, e.end_date) === filter),
        )
        .filter((e) => e.name.toLowerCase().includes(q.trim().toLowerCase()))
        .sort((a, b) =>
          sort === "name"
            ? a.name.localeCompare(b.name)
            : sort === "oldest"
              ? a.date.localeCompare(b.date)
              : b.date.localeCompare(a.date),
        ),
    [events, filter, q, sort],
  );

  const active = (events ?? []).filter((e) => !e.archived);
  const countOf = (status: EventStatus) =>
    active.filter((e) => eventStatus(e.date, undefined, e.end_date) === status).length;
  const chart = shown.slice(0, 8).map((e) => ({ label: e.name, value: counts[e.id]?.present ?? 0 }));

  return (
    <>
      <PageHead title="Events">
        <button className="btn" onClick={() => setCreating(true)}>
          <Icon name="plus" size={18} />
          New event
        </button>
      </PageHead>

      {creating && (
        <NewEventModal
          onClose={() => setCreating(false)}
          onCreated={() => {
            setCreating(false);
            load();
          }}
        />
      )}

      <div className="ap-stats">
        <Stat value={active.length} label="Events" accent="var(--cyan)" />
        <Stat value={countOf("live")} label="Today" accent="var(--coral)" />
        <Stat value={countOf("upcoming")} label="Upcoming" />
        <Stat value={countOf("finished")} label="Finished" accent="#ffe08a" />
      </div>

      {chart.length > 0 && (
        <section className="ap-panel">
          <h2>Check-ins per event</h2>
          <BarChart data={chart} />
        </section>
      )}

      <div className="ap-toolbar">
        <input
          type="search"
          aria-label="Search events"
          placeholder="Search events"
          value={q}
          maxLength={RULES.search.max}
          onChange={(e) => setQ(clean(e.target.value, RULES.search))}
        />
        <select aria-label="Sort events" value={sort} onChange={(e) => setSort(e.target.value)}>
          <option value="latest">Latest date first</option>
          <option value="oldest">Oldest date first</option>
          <option value="name">Name A to Z</option>
        </select>
      </div>

      <div className="ap-filters">
        {FILTERS.map(([key, label]) => (
          <button key={key} className={`ap-tab ${filter === key ? "on" : ""}`} onClick={() => setFilter(key)}>
            {label}
          </button>
        ))}
      </div>

      {failed && (
        <p className="err" role="alert">
          Could not load events. If you just updated, run the 004 database script.
        </p>
      )}
      {events === null ? (
        <ListSkeleton rows={3} />
      ) : !shown.length ? (
        <p className="ap-empty">
          {events.length ? "No events in this view." : "No events yet. Press New event to create your first one."}
        </p>
      ) : (
        <div className="ap-events">
          {shown.map((e) => {
            const c = counts[e.id] ?? { total: 0, present: 0 };
            const { day, month } = dayParts(e.date);
            return (
              <Link key={e.id} href={`/dashboard/events/${e.id}`} className="ap-event">
                <div className="ap-date">
                  <b>{day}</b>
                  <span>{month}</span>
                </div>
                <div>
                  <h3>{e.name}</h3>
                  <StatusChip status={eventStatus(e.date, undefined, e.end_date)} />{" "}
                  <small className="ap-muted">
                    {[e.category, timeRange(e.start_time, e.end_time), e.venues?.name].filter(Boolean).join(" · ")}
                  </small>
                </div>
                <div className="ap-count">
                  <b>{c.present}</b>
                  <span className="ap-muted"> / {c.total}</span>
                  <div className="ap-meter">
                    <i style={{ width: `${c.total ? (c.present / c.total) * 100 : 0}%` }} />
                  </div>
                </div>
              </Link>
            );
          })}
        </div>
      )}
    </>
  );
}
