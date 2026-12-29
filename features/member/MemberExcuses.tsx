"use client";
import { useState } from "react";
import { db } from "@/lib/supabase";
import { RULES, check, clean } from "@/lib/validation";
import { shortDate } from "@/lib/format";
import PageHead from "@/features/shell/PageHead";
import { ListSkeleton } from "@/features/shell/Skeleton";
import { useConfirm } from "@/features/ui/ConfirmProvider";
import { EXCUSE_CHIP } from "@/features/excuses/data";
import { memberError, useMemberEvents } from "./data";

export default function MemberExcuses() {
  const confirm = useConfirm();
  const { data, error, reload } = useMemberEvents();
  const [eventId, setEventId] = useState("");
  const [reason, setReason] = useState("");
  const [err, setErr] = useState("");
  const [msg, setMsg] = useState("");

  if (!data) return error ? <p className="ap-empty">Could not load your letters.</p> : <ListSkeleton />;
  const can = data.filter((e) => e.my_status && !e.checked_in_at && !e.excuse_status);
  const sent = data.filter((e) => e.excuse_status);

  const submit = async (e: React.FormEvent) => {
    e.preventDefault();
    setMsg("");
    const problem = !eventId ? "Choose the event." : check(reason, RULES.message);
    setErr(problem);
    if (problem) return;
    if (!(await confirm({ title: "Send excuse letter?", message: "The officers will review it.", action: "Send" })))
      return;
    const r = await db.rpc("member_excuse", { p_event: eventId, p_reason: reason.trim() });
    if (r.error) return setErr(memberError(r.error.message));
    setEventId("");
    setReason("");
    setMsg("Your letter was sent.");
    reload();
  };

  return (
    <>
      <PageHead title="Excuse letters" />
      <div className="ap-split">
        <section className="ap-panel">
          <h2>My letters</h2>
          {!sent.length ? (
            <p className="ap-empty">No letters yet.</p>
          ) : (
            <ul className="ap-list">
              {sent.map((e) => (
                <li key={e.id}>
                  <div>
                    <b>{e.name}</b>
                    <br />
                    <small className="ap-muted">
                      {shortDate(e.date)}
                      {e.excuse_reply && ` · Reply: ${e.excuse_reply}`}
                    </small>
                  </div>
                  <span className={`ap-chip ${EXCUSE_CHIP[e.excuse_status!]}`}>{e.excuse_status}</span>
                </li>
              ))}
            </ul>
          )}
        </section>
        <form className="ap-panel" onSubmit={submit} noValidate>
          <h2>Write one</h2>
          <label className="ap-extra">
            Event
            <select value={eventId} onChange={(e) => setEventId(e.target.value)}>
              <option value="">Choose an event</option>
              {can.map((e) => (
                <option key={e.id} value={e.id}>
                  {e.name} ({shortDate(e.date)})
                </option>
              ))}
            </select>
            {!can.length && (
              <small className="ap-muted">You can write one for an event you registered for and did not attend.</small>
            )}
          </label>
          <label className="ap-extra">
            Reason
            <textarea
              rows={5}
              maxLength={RULES.message.max}
              value={reason}
              onChange={(e) => setReason(clean(e.target.value, RULES.message))}
            />
          </label>
          {err && (
            <p className="err" role="alert">
              {err}
            </p>
          )}
          {msg && (
            <p className="ap-ok" role="status">
              {msg}
            </p>
          )}
          <button className="btn dark">Send letter</button>
        </form>
      </div>
    </>
  );
}
