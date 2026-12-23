"use client";
import { useState } from "react";
import Papa from "papaparse";
import { db } from "@/lib/supabase";
import { RULES, check } from "@/lib/validation";
import Field from "@/features/ui/Field";
type Row = { name?: string; section?: string };
export default function AddAttendees({ eventId, onDone }: { eventId: string; onDone: () => void }) {
  const [name, setName] = useState(""), [err, setErr] = useState(""), [msg, setMsg] = useState("");
  const save = async (rows: { name: string; section: string }[], here = false) => {
    const { error } = await db.from("attendees").insert(rows.map(r => ({ event_id: eventId, name: r.name, section: r.section, checked_in_at: here ? new Date().toISOString() : null })));
    if (error) return setMsg(error.message);
    setMsg(`Added ${rows.length}.`); onDone();
  };
  const walkIn = () => {
    const m = check(name, RULES.name);
    setErr(m);
    if (m) return;
    save([{ name: name.trim(), section: "Walk-in" }], true); setName("");
  };
  const importCsv = (f: File) => {
    if (!f.name.toLowerCase().endsWith(".csv") || f.size > 500_000) return setMsg("Choose a .csv file under 500 KB.");
    Papa.parse<Row>(f, { header: true, skipEmptyLines: true, transformHeader: h => h.trim().toLowerCase(), complete: r => {
      if (r.data.length > 2000) return setMsg("Too many rows. The maximum is 2000.");
      const good: { name: string; section: string }[] = [];
      let bad = 0;
      for (const x of r.data) {
        const n = (x.name ?? "").trim(), s = (x.section ?? "").trim();
        if (check(n, RULES.name) || check(s, RULES.section)) bad++; else good.push({ name: n, section: s });
      }
      if (!good.length) return setMsg(`No valid rows. ${bad} skipped. Headers must be name,section.`);
      save(good).then(() => { if (bad) setMsg(`Added ${good.length}. Skipped ${bad} rows with invalid characters.`); });
    } });
  };
  return (<section className="tile">
    <h2>Add people</h2>
    <label>Import CSV (name,section)<input type="file" accept=".csv" onChange={e => { const f = e.target.files?.[0]; if (f) importCsv(f); e.target.value = ""; }} /></label>
    <Field label="Walk-in name" value={name} onChange={setName} rule={RULES.name} error={err} placeholder="Juan Dela Cruz" />
    <button onClick={walkIn}>Add walk-in</button>
    <p role="status">{msg}</p>
  </section>);
}