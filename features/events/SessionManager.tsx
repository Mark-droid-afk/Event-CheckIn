"use client";
import { useState } from "react";
import { RULES, check } from "@/lib/validation";
import Field from "@/features/ui/Field";
import type { Session } from "./domain/event";
import { addSession, removeSession, updateSession } from "./data/eventRepository";

type Props = { eventId: string; sessions: Session[]; onChanged: () => void };

export default function SessionManager({ eventId, sessions, onChanged }: Props) {
  const [name, setName] = useState("");
  const [late, setLate] = useState("");
  const [sure, setSure] = useState("");
  const [err, setErr] = useState("");

  const run = async (action: Promise<boolean>) => {
    setErr((await action) ? "" : "Could not save that session.");
    setSure("");
    onChanged();
  };
  const add = (e: React.FormEvent) => {
    e.preventDefault();
    const problem = check(name, RULES.eventName);
    if (problem) return setErr(problem);
    run(addSession(eventId, name.trim(), late || null));
    setName(""); setLate("");
  };

  return (
    <section className="ap-panel">
      <h2>Sessions</h2>
      <p className="ap-muted">Each session keeps its own attendance.</p>
      {sessions.map(s => (
        <div className="ap-session" key={s.id}>
          <b>{s.name}</b>
          <label>Late after
            <input type="time" key={s.late_after} defaultValue={s.late_after?.slice(0, 5) ?? ""}
              onBlur={e => {
                if (e.target.value !== (s.late_after?.slice(0, 5) ?? "")) run(updateSession(s.id, { late_after: e.target.value || null }));
              }} />
          </label>
          {sessions.length > 1 && (sure === s.id
            ? <button className="sm danger" onClick={() => run(removeSession(s.id))}>Delete with check-ins</button>
            : <button className="sm btn-line" onClick={() => setSure(s.id)}>Remove</button>)}
        </div>
      ))}
      <form className="ap-newsession" onSubmit={add} noValidate>
        <div className="ap-pair">
          <Field label="New session" value={name} onChange={setName} rule={RULES.eventName} placeholder="Afternoon" />
          <Field label="Late after (optional)" type="time" value={late} onChange={setLate} />
        </div>
        <button className="btn dark">Add session</button>
      </form>
      {err && <p className="err" role="alert">{err}</p>}
    </section>
  );
}
