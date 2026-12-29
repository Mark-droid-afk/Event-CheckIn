"use client";
import { useState } from "react";
import { RULES, check } from "@/lib/validation";
import Field from "@/features/ui/Field";
import { useConfirm } from "@/features/ui/ConfirmProvider";
import type { Session } from "./domain/event";
import { addSession, removeSession, updateSession } from "./data/eventRepository";

type Props = { eventId: string; sessions: Session[]; onChanged: () => void };

export default function SessionManager({ eventId, sessions, onChanged }: Props) {
  const confirm = useConfirm();
  const [name, setName] = useState("");
  const [late, setLate] = useState("");
  const [err, setErr] = useState("");

  const run = async (action: Promise<boolean>) => {
    setErr((await action) ? "" : "Could not save that session.");
    onChanged();
  };
  const add = async (e: React.FormEvent) => {
    e.preventDefault();
    const problem = check(name, RULES.eventName);
    if (problem) return setErr(problem);
    if (!(await confirm({ title: "Add session?", message: `Add "${name.trim()}" to this event.`, action: "Add" })))
      return;
    run(addSession(eventId, name.trim(), late || null));
    setName("");
    setLate("");
  };
  const remove = async (s: Session) => {
    if (
      await confirm({
        title: "Remove session?",
        message: `"${s.name}" and its check-ins will be deleted.`,
        action: "Remove",
        danger: true,
      })
    )
      run(removeSession(s.id));
  };
  const setCutoff = async (s: Session, value: string, input: HTMLInputElement) => {
    const current = s.late_after?.slice(0, 5) ?? "";
    if (value === current) return;
    if (
      await confirm({
        title: "Change late time?",
        message: value
          ? `Arrivals after ${value} count as late in "${s.name}".`
          : `Stop marking late arrivals in "${s.name}".`,
        action: "Change",
      })
    ) {
      run(updateSession(s.id, { late_after: value || null }));
    } else input.value = current;
  };

  return (
    <section className="ap-panel">
      <h2>Sessions</h2>
      <p className="ap-muted">Each session keeps its own attendance.</p>
      {sessions.map((s) => (
        <div className="ap-session" key={s.id}>
          <b>{s.name}</b>
          <label>
            Late after
            <input
              type="time"
              key={s.late_after}
              defaultValue={s.late_after?.slice(0, 5) ?? ""}
              onBlur={(e) => setCutoff(s, e.target.value, e.target)}
            />
          </label>
          {sessions.length > 1 && (
            <button className="sm btn-line" onClick={() => remove(s)}>
              Remove
            </button>
          )}
        </div>
      ))}
      <form className="ap-newsession" onSubmit={add} noValidate>
        <div className="ap-pair">
          <Field label="New session" value={name} onChange={setName} rule={RULES.eventName} placeholder="Afternoon" />
          <Field label="Late after (optional)" type="time" value={late} onChange={setLate} />
        </div>
        <button className="btn dark">Add session</button>
      </form>
      {err && (
        <p className="err" role="alert">
          {err}
        </p>
      )}
    </section>
  );
}
