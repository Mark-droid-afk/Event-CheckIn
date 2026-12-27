"use client";
import { useMemo, useState } from "react";
import Link from "next/link";
import type { Attendee } from "@/lib/supabase";
import { RULES } from "@/lib/validation";
import Field from "@/features/ui/Field";
import Icon from "@/features/ui/Icon";
import { checkIn, undoCheckIn } from "@/features/checkin/checkIn";

type Filter = "all" | "present" | "absent";
const FILTERS: [Filter, string][] = [["all", "Everyone"], ["present", "Present"], ["absent", "Not yet"]];
const clock = (iso: string) => new Date(iso).toLocaleTimeString([], { hour: "2-digit", minute: "2-digit" });

export default function AttendeeTable({ list, eventId, onChanged }: { list: Attendee[]; eventId: string; onChanged: () => void }) {
  const [q, setQ] = useState("");
  const [filter, setFilter] = useState<Filter>("all");
  const [busy, setBusy] = useState("");

  const rows = useMemo(() => {
    const needle = q.toLowerCase();
    return list.filter(a => (filter === "all" || (filter === "present") === !!a.checked_in_at) && `${a.name} ${a.section}`.toLowerCase().includes(needle));
  }, [list, q, filter]);

  const toggle = async (a: Attendee) => {
    setBusy(a.id);
    if (a.checked_in_at) await undoCheckIn(a.id); else await checkIn(eventId, a.token);
    setBusy("");
    onChanged();
  };

  return (
    <section className="ap-panel">
      <Field label="Search" value={q} onChange={setQ} rule={RULES.search} placeholder="Name or section" />
      <div className="ap-filters">
        {FILTERS.map(([key, label]) => <button key={key} className={`ap-tab ${filter === key ? "on" : ""}`} onClick={() => setFilter(key)}>{label}</button>)}
      </div>
      {!rows.length ? <p className="ap-empty">{list.length ? "Nobody matches that search." : "No attendees yet. Import a CSV on the Scan tab."}</p> : rows.map(a => (
        <div className="ap-att" key={a.id}>
          <div><b>{a.name}</b><br /><small>{a.section || "No section"}</small></div>
          <span className={`ap-chip ${a.checked_in_at ? "on" : ""}`}>{a.checked_in_at ? `In ${clock(a.checked_in_at)}` : "Not yet"}</span>
          <Link href={`/ticket/${a.token}`} target="_blank" className="ap-linkbtn">Ticket</Link>
          <button className={`sm ${a.checked_in_at ? "btn-line" : ""}`} disabled={busy === a.id} onClick={() => toggle(a)}>
            {a.checked_in_at ? <><Icon name="undo" size={14} /> Undo</> : "Check in"}
          </button>
        </div>
      ))}
    </section>
  );
}