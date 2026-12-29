"use client";
import { useCallback, useEffect, useMemo, useState } from "react";
import Link from "next/link";
import { db, type EventRow } from "@/lib/supabase";
import { RULES, check, checkDate } from "@/lib/validation";
import Field from "@/features/ui/Field";
import Icon from "@/features/ui/Icon";
import PageHead from "@/features/shell/PageHead";
import { ListSkeleton } from "@/features/shell/Skeleton";
import StatusChip from "./StatusChip";
import { dayParts, eventStatus, type EventStatus } from "./status";

type Counts = Record<string, { total: number; present: number }>;
type Filter = "all" | EventStatus | "archived";
type ListedEvent = EventRow & { archived: boolean };
const FILTERS: [Filter, string][] = [["all", "All"], ["live", "Today"], ["upcoming", "Upcoming"], ["finished", "Finished"], ["archived", "Archived"]];

export default function EventList() {
  const [events, setEvents] = useState<ListedEvent[] | null>(null);
  const [counts, setCounts] = useState<Counts>({});
  const [filter, setFilter] = useState<Filter>("all");
  const [creating, setCreating] = useState(false);
  const [name, setName] = useState("");
  const [date, setDate] = useState("");
  const [errs, setErrs] = useState<Record<string, string>>({});

  const load = useCallback(async () => {
    const [ev, att] = await Promise.all([
      db.from("events").select("id,name,date,archived").order("date", { ascending: false }),
      db.from("attendees").select("event_id,checked_in_at").eq("status", "registered").limit(5000),
    ]);
    if (ev.error) return setErrs(e => ({ ...e, form: "Could not load events." }));
    const next: Counts = {};
    for (const a of (att.data ?? []) as { event_id: string; checked_in_at: string | null }[]) {
      const c = (next[a.event_id] ??= { total: 0, present: 0 });
      c.total++;
      if (a.checked_in_at) c.present++;
    }
    setCounts(next);
    setEvents((ev.data ?? []) as ListedEvent[]);
  }, []);
  useEffect(() => { load(); }, [load]);

  const create = async (e: React.FormEvent) => {
    e.preventDefault();
    const next = { name: check(name, RULES.eventName), date: checkDate(date) };
    setErrs(next);
    if (next.name || next.date) return;
    const r = await db.from("events").insert({ name: name.trim(), date });
    if (r.error) return setErrs({ form: "Could not create the event." });
    setName(""); setDate(""); setCreating(false);
    load();
  };

  const shown = useMemo(() => (events ?? []).filter(e =>
    filter === "archived" ? e.archived : !e.archived && (filter === "all" || eventStatus(e.date) === filter)), [events, filter]);

  return (
    <>
      <PageHead title="Events">
        <button className="btn" onClick={() => setCreating(!creating)}><Icon name={creating ? "close" : "plus"} size={18} />{creating ? "Cancel" : "New event"}</button>
      </PageHead>

      {creating && (
        <form className="ap-panel ap-formrow" onSubmit={create} noValidate>
          <Field label="Event name" value={name} onChange={setName} rule={RULES.eventName} error={errs.name} placeholder="General Assembly" />
          <Field label="Date" type="date" value={date} onChange={setDate} error={errs.date} />
          <button className="btn dark">Create event</button>
          {errs.form && <p className="err" role="alert">{errs.form}</p>}
        </form>
      )}

      <div className="ap-filters">
        {FILTERS.map(([key, label]) => <button key={key} className={`ap-tab ${filter === key ? "on" : ""}`} onClick={() => setFilter(key)}>{label}</button>)}
      </div>

      {events === null ? <ListSkeleton rows={3} /> : !shown.length ? (
        <p className="ap-empty">{events.length ? "No events in this view." : "No events yet. Press New event to create your first one."}</p>
      ) : (
        <div className="ap-events">
          {shown.map(e => {
            const c = counts[e.id] ?? { total: 0, present: 0 };
            const { day, month } = dayParts(e.date);
            return (
              <Link key={e.id} href={`/dashboard/events/${e.id}`} className="ap-event">
                <div className="ap-date"><b>{day}</b><span>{month}</span></div>
                <div><h3>{e.name}</h3><StatusChip status={eventStatus(e.date)} /></div>
                <div className="ap-count">
                  <b>{c.present}</b><span className="ap-muted"> / {c.total}</span>
                  <div className="ap-meter"><i style={{ width: `${c.total ? (c.present / c.total) * 100 : 0}%` }} /></div>
                </div>
              </Link>
            );
          })}
        </div>
      )}
    </>
  );
}