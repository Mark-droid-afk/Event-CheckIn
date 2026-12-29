"use client";
import Link from "next/link";
import { useState } from "react";
import { db } from "@/lib/supabase";
import { RULES, check, clean } from "@/lib/validation";
import { unwrap, useQuery } from "@/features/live/useQuery";
import { useConfirm } from "@/features/ui/ConfirmProvider";
import { useCurrentProfile } from "@/features/auth/ProfileContext";
import { fetchPeople, personName } from "@/features/members/data";

type Task = { id: string; event_id: string; title: string; assignee: string | null; done: boolean };
const COLS = "id,event_id,title,assignee,done";
const setDone = (id: string, done: boolean) => db.from("event_tasks").update({ done }).eq("id", id);

export default function Tasks({ eventId }: { eventId: string }) {
  const confirm = useConfirm();
  const { data, error, reload } = useQuery(async () => {
    const [tasks, people] = await Promise.all([
      unwrap<Task[]>(db.from("event_tasks").select(COLS).eq("event_id", eventId).order("created_at")),
      fetchPeople(),
    ]);
    return { tasks, staff: people.filter((p) => p.role === "officer" || p.role === "admin"), people };
  }, ["event_tasks"]);
  const [title, setTitle] = useState("");
  const [assignee, setAssignee] = useState("");
  const [msg, setMsg] = useState("");
  if (!data) return <p className="ap-empty">{error ? "Run the 005 database script to use tasks." : "Loading…"}</p>;

  const add = async (e: React.FormEvent) => {
    e.preventDefault();
    const problem = check(title, RULES.eventName);
    if (problem) return setMsg(problem);
    const r = await db
      .from("event_tasks")
      .insert({ event_id: eventId, title: title.trim(), assignee: assignee || null });
    setMsg(r.error ? "Could not add the task." : "");
    if (!r.error) setTitle("");
    reload();
  };
  const remove = async (t: Task) => {
    if (!(await confirm({ title: "Delete task?", message: t.title, action: "Delete", danger: true }))) return;
    await db.from("event_tasks").delete().eq("id", t.id);
    reload();
  };

  return (
    <section className="ap-panel">
      <h2>Officer tasks</h2>
      <form className="ap-toolbar" onSubmit={add} noValidate>
        <input
          type="text"
          aria-label="Task"
          placeholder="Set up the sound system"
          maxLength={RULES.eventName.max}
          value={title}
          onChange={(e) => setTitle(clean(e.target.value, RULES.eventName))}
        />
        <select aria-label="Who" value={assignee} onChange={(e) => setAssignee(e.target.value)}>
          <option value="">Anyone</option>
          {data.staff.map((p) => (
            <option key={p.id} value={p.id}>
              {p.full_name || p.email}
            </option>
          ))}
        </select>
        <button className="btn dark">Add task</button>
      </form>
      {msg && (
        <p className="err" role="alert">
          {msg}
        </p>
      )}
      {!data.tasks.length ? (
        <p className="ap-empty">No tasks yet.</p>
      ) : (
        <ul className="ap-list">
          {data.tasks.map((t) => (
            <li key={t.id}>
              <div>
                <label className="ap-check">
                  <input
                    type="checkbox"
                    checked={t.done}
                    onChange={async (e) => {
                      await setDone(t.id, e.target.checked);
                      reload();
                    }}
                  />{" "}
                  {t.title}
                </label>
              </div>
              <small>{t.assignee ? personName(data.people, t.assignee) : "Anyone"}</small>
              <button className="sm btn-line" onClick={() => remove(t)}>
                Delete
              </button>
            </li>
          ))}
        </ul>
      )}
    </section>
  );
}

/** The signed-in officer's open tasks, shown on the overview. */
export function MyTasks() {
  const me = useCurrentProfile();
  const { data, reload } = useQuery(
    () => unwrap<Task[]>(db.from("event_tasks").select(COLS).eq("assignee", me.id).eq("done", false).limit(10)),
    ["event_tasks"],
  );
  if (!data?.length) return null;
  return (
    <section className="ap-panel">
      <h2>My tasks</h2>
      <ul className="ap-list">
        {data.map((t) => (
          <li key={t.id}>
            <div>
              <Link href={`/dashboard/events/${t.event_id}`}>{t.title}</Link>
            </div>
            <button
              className="sm btn-line"
              onClick={async () => {
                await setDone(t.id, true);
                reload();
              }}
            >
              Done
            </button>
          </li>
        ))}
      </ul>
    </section>
  );
}
