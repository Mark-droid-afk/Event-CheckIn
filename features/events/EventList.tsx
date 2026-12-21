"use client";
import { useEffect, useState } from "react";
import Link from "next/link";
import { db } from "@/lib/supabase";
export default function EventList() {
  const [list, setList] = useState<{ id: string; name: string; date: string }[]>([]);
  const [name, setName] = useState(""), [date, setDate] = useState(""), [error, setError] = useState("");
  const load = async () => { const r = await db.from("events").select().order("date", { ascending: false }); setList(r.data ?? []); setError(r.error?.message ?? ""); };
  useEffect(() => { load(); }, []);
  const add = async () => {
    if (!name.trim() || !date) return setError("Enter a name and a date.");
    const r = await db.from("events").insert({ name: name.trim(), date });
    if (r.error) return setError(r.error.message);
    setName(""); load();
  };
  return (<div className="bento">
    <section className="tile accent">
      <h2>New event</h2>
      <input aria-label="Event name" placeholder="Event name" value={name} onChange={e => setName(e.target.value)} />
      <input aria-label="Date" type="date" value={date} onChange={e => setDate(e.target.value)} />
      <button onClick={add}>Create event</button><p role="alert">{error}</p>
    </section>
    {list.map(e => <Link key={e.id} href={`/events/${e.id}`} className="tile"><h2>{e.name}</h2>{e.date}</Link>)}
  </div>);
}
