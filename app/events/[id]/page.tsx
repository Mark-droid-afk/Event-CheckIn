"use client";
import { useCallback, useEffect, useState } from "react";
import { useParams } from "next/navigation";
import Link from "next/link";
import { db, Attendee } from "@/lib/supabase";
import { RULES } from "@/lib/validation";
import LoginGate from "@/features/auth/LoginGate";
import AddAttendees from "@/features/attendees/AddAttendees";
import Scanner from "@/features/checkin/Scanner";
import { checkIn } from "@/features/checkin/checkIn";
import { exportCsv } from "@/features/reports/exportCsv";
import Field from "@/features/ui/Field";
function Dashboard() {
  const { id } = useParams<{ id: string }>();
  const [list, setList] = useState<Attendee[]>([]), [q, setQ] = useState("");
  const load = useCallback(async () => { const r = await db.from("attendees").select().eq("event_id", id).order("name"); setList(r.data ?? []); }, [id]);
  useEffect(() => { load(); const t = setInterval(load, 5000); return () => clearInterval(t); }, [load]);
  const present = list.filter(a => a.checked_in_at).length;
  return (<div className="bento">
    <Scanner eventId={id} onDone={load} />
    <section className="tile accent"><p className="count">{present}/{list.length}</p>checked in<button onClick={() => exportCsv(list)}>Export CSV</button></section>
    <AddAttendees eventId={id} onDone={load} />
    <section className="tile full">
      <h2>Attendees</h2>
      <Field label="Search" value={q} onChange={setQ} rule={RULES.search} placeholder="Name or section" />
      <ul>{list.filter(a => `${a.name} ${a.section}`.toLowerCase().includes(q.toLowerCase())).map(a => <li key={a.id}>
        <span>{a.name} <small>{a.section}</small></span>
        <Link href={`/ticket/${a.token}`} target="_blank">Ticket</Link>
        {a.checked_in_at ? <b>In</b> : <button onClick={async () => { await checkIn(id, a.token); load(); }}>Check in</button>}
      </li>)}</ul>
    </section>
  </div>);
}
export default function Page() { return <LoginGate><Dashboard /></LoginGate>; }