"use client";
import { useState } from "react";
import Papa from "papaparse";
import { db } from "@/lib/supabase";
export default function AddAttendees({ eventId, onDone }: { eventId: string; onDone: () => void }) {
  const [name, setName] = useState(""), [msg, setMsg] = useState("");
  const insert = async (rows: { name: string; section: string }[], here = false) => {
    const clean = rows.filter(r => r.name?.trim()).map(r => ({ event_id: eventId, name: r.name.trim(), section: r.section?.trim() ?? "", checked_in_at: here ? new Date().toISOString() : null }));
    if (!clean.length) return setMsg("No names found. CSV headers must be: name,section");
    const { error } = await db.from("attendees").insert(clean);
    setMsg(error?.message ?? `Added ${clean.length}.`); onDone();
  };
  return (<section className="tile">
    <h2>Add people</h2>
    <label>Import CSV (name,section)<input type="file" accept=".csv" onChange={e => { const f = e.target.files?.[0]; if (f) Papa.parse<{ name: string; section: string }>(f, { header: true, skipEmptyLines: true, complete: r => insert(r.data) }); }} /></label>
    <input aria-label="Walk-in name" placeholder="Walk-in name" value={name} onChange={e => setName(e.target.value)} />
    <button onClick={() => { insert([{ name, section: "Walk-in" }], true); setName(""); }}>Add walk-in</button>
    <p role="status">{msg}</p>
  </section>);
}
