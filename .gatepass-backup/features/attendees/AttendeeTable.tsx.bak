"use client";
import { useMemo, useState } from "react";
import Link from "next/link";
import { RULES } from "@/lib/validation";
import Field from "@/features/ui/Field";
import Icon from "@/features/ui/Icon";
import { promoteAttendee, scanTicket, undoCheckIn } from "@/features/attendance/data/attendanceRepository";
import { describeScan, type AttendeeRow, type ScanMode } from "@/features/attendance/domain/attendance";

type Filter = "all" | "present" | "absent" | "late" | "left" | "waitlist";
const FILTERS: Record<Filter, [string, (a: AttendeeRow) => boolean]> = {
  all: ["Everyone", () => true],
  present: ["Present", a => !!a.checked_in_at],
  absent: ["Not yet", a => !a.checked_in_at && a.status === "registered"],
  late: ["Late", a => a.late],
  left: ["Left", a => !!a.time_out],
  waitlist: ["Waitlist", a => a.status === "waitlisted"],
};
const clock = (iso: string) => new Date(iso).toLocaleTimeString([], { hour: "2-digit", minute: "2-digit" });

function statusText(a: AttendeeRow) {
  if (a.status === "waitlisted") return "Waitlist";
  if (!a.checked_in_at) return "Not yet";
  const late = a.late ? " (late)" : "";
  const out = a.time_out ? `, out ${clock(a.time_out)}` : "";
  return `In ${clock(a.checked_in_at)}${late}${out}`;
}

type Props = { list: AttendeeRow[]; eventId: string; sessionId: string; onChanged: () => void };

export default function AttendeeTable({ list, eventId, sessionId, onChanged }: Props) {
  const [q, setQ] = useState("");
  const [filter, setFilter] = useState<Filter>("all");
  const [busy, setBusy] = useState("");
  const [msg, setMsg] = useState("");

  const rows = useMemo(() => {
    const needle = q.toLowerCase();
    return list.filter(a => FILTERS[filter][1](a) && `${a.name} ${a.section}`.toLowerCase().includes(needle));
  }, [list, q, filter]);

  const run = async (id: string, action: () => Promise<string>) => {
    setBusy(id);
    setMsg(await action());
    setBusy("");
    onChanged();
  };
  const scan = (a: AttendeeRow, mode: ScanMode) => run(a.id, async () => {
    const r = await scanTicket(eventId, sessionId, a.token, mode);
    return describeScan(r.result, r.person).text;
  });
  const undo = (a: AttendeeRow) => run(a.id, async () => ((await undoCheckIn(sessionId, a.id)) ? "Check-in removed." : "Could not undo."));
  const promote = (a: AttendeeRow) => run(a.id, () => promoteAttendee(a.id));

  return (
    <section className="ap-panel">
      <Field label="Search" value={q} onChange={setQ} rule={RULES.search} placeholder="Name or section" />
      <div className="ap-filters">
        {(Object.keys(FILTERS) as Filter[]).map(key => (
          <button key={key} className={`ap-tab ${filter === key ? "on" : ""}`} onClick={() => setFilter(key)}>{FILTERS[key][0]}</button>
        ))}
      </div>
      <p role="status">{msg}</p>
      {!rows.length ? <p className="ap-empty">{list.length ? "Nobody matches." : "No attendees yet. Import a CSV on the Scan tab."}</p> : rows.map(a => (
        <div className="ap-att" key={a.id}>
          <div>
            <b>{a.name}</b><br />
            <small>{[a.section || "No section", ...Object.entries(a.extra).map(([k, v]) => `${k}: ${v}`)].join(" · ")}</small>
          </div>
          <span className={`ap-chip ${a.checked_in_at ? "on" : a.status === "waitlisted" ? "pending" : ""}`}>{statusText(a)}</span>
          <Link href={`/ticket/${a.token}`} target="_blank" className="ap-linkbtn">Ticket</Link>
          <div className="ap-actions">
            {a.status === "waitlisted" ? (
              <button className="sm" disabled={busy === a.id} onClick={() => promote(a)}>Give slot</button>
            ) : !a.checked_in_at ? (
              <button className="sm" disabled={busy === a.id} onClick={() => scan(a, "in")}>Check in</button>
            ) : (
              <>
                {!a.time_out && <button className="sm" disabled={busy === a.id} onClick={() => scan(a, "out")}>Time out</button>}
                <button className="sm btn-line" disabled={busy === a.id} onClick={() => undo(a)}><Icon name="undo" size={14} /> Undo</button>
              </>
            )}
          </div>
        </div>
      ))}
    </section>
  );
}