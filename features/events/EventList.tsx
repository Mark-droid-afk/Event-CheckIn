"use client";
import { useEffect, useState } from "react";
import Link from "next/link";
import { db } from "@/lib/supabase";
import { RULES, check, checkDate } from "@/lib/validation";
import Field from "@/features/ui/Field";
export default function EventList() {
  const [list, setList] = useState<{ id: string; name: string; date: string }[]>([]);
  const [name, setName] = useState(""), [date, setDate] = useState(""), [errs, setErrs] = useState<Record<string, string>>({});
  const load = async () => {
    const r = await db.from("events").select().order("date", { ascending: false });
    setList(r.data ?? []);
    if (r.error) setErrs(e => ({ ...e, form: r.error!.message }));
  };
  useEffect(() => { load(); }, []);
  const add = async () => {
    const next = { name: check(name, RULES.eventName), date: checkDate(date) };
    setErrs(next);
    if (next.name || next.date) return;
    const r = await db.from("events").insert({ name: name.trim(), date });
    if (r.error) return setErrs({ form: r.error.message });
    setName(""); setDate(""); load();
  };
  return (<div className="bento">
    <section className="tile accent">
      <h2>New event</h2>
      <Field label="Event name" value={name} onChange={setName} rule={RULES.eventName} error={errs.name} placeholder="General Assembly" />
      <Field label="Date" type="date" value={date} onChange={setDate} error={errs.date} />
      <button onClick={add}>Create event</button><p className="err" role="alert">{errs.form}</p>
    </section>
    {list.map(e => <Link key={e.id} href={`/events/${e.id}`} className="tile"><h2>{e.name}</h2>{e.date}</Link>)}
  </div>);
}