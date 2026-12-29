"use client";
import { useState } from "react";
import { QRCodeSVG } from "qrcode.react";
import { db } from "@/lib/supabase";
import { unwrap, useQuery } from "@/features/live/useQuery";
import { useConfirm } from "@/features/ui/ConfirmProvider";

type Info = { self_checkin: boolean; self_code: string; fine: number };
type Props = { eventId: string; eventName: string; onFilled: () => void };

/** Poster check-in, absence fine, member list and email reminders for one event. */
export default function EventTools({ eventId, eventName, onFilled }: Props) {
  const confirm = useConfirm();
  const { data, reload } = useQuery(
    () => unwrap<Info | null>(db.from("events").select("self_checkin,self_code,fine").eq("id", eventId).maybeSingle()),
    ["events"],
  );
  const [fine, setFine] = useState<string | null>(null);
  const [msg, setMsg] = useState("");
  const [busy, setBusy] = useState(false);
  if (!data) return <p className="ap-empty">Run the 005 database script to use these tools.</p>;
  const link = `${window.location.origin}/member/checkin?code=${data.self_code}`;

  const toggle = async () => {
    const on = !data.self_checkin;
    if (
      !(await confirm({
        title: on ? "Allow poster check-in?" : "Stop poster check-in?",
        message: on
          ? "Registered members can check themselves in by scanning the poster on the event day. A photo of the poster could be shared, so use it only where you can watch the door."
          : "The poster QR will stop working.",
        action: on ? "Allow" : "Stop",
      }))
    )
      return;
    await db.from("events").update({ self_checkin: on }).eq("id", eventId);
    reload();
  };
  const saveFine = async () => {
    const value = Number(fine ?? data.fine);
    if (!Number.isFinite(value) || value < 0 || value > 100000) return setMsg("Enter an amount from 0 to 100000.");
    const r = await db.from("events").update({ fine: value }).eq("id", eventId);
    setMsg(r.error ? "Could not save the fine." : "Fine saved.");
    reload();
  };
  const addRoster = async () => {
    if (
      !(await confirm({
        title: "Add the member list?",
        message: "Everyone on your imported list who is not yet in this event will be registered.",
        action: "Add",
      }))
    )
      return;
    const r = await db.rpc("roster_to_event", { p_event: eventId });
    setMsg(r.error ? "Could not add the list." : `${r.data} added.`);
    onFilled();
  };
  const email = async () => {
    if (
      !(await confirm({
        title: "Email reminders?",
        message: `Send ticket reminders to registered members of ${eventName}.`,
        action: "Send",
      }))
    )
      return;
    setBusy(true);
    const token = (await db.auth.getSession()).data.session?.access_token;
    const res = await fetch("/api/email", {
      method: "POST",
      headers: { "content-type": "application/json", authorization: `Bearer ${token}` },
      body: JSON.stringify({ eventId }),
    }).catch(() => null);
    const body = await res?.json().catch(() => null);
    setBusy(false);
    setMsg(body?.message ?? "Could not send the emails.");
  };

  return (
    <div className="ap-columns">
      <section className="ap-panel ap-poster">
        <h2>Poster check-in</h2>
        {data.self_checkin ? (
          <>
            <span className="ap-qr">
              <QRCodeSVG value={link} size={220} marginSize={2} />
            </span>
            <p>
              <b>{eventName}</b>
              <br />
              Scan with your phone camera to check in.
            </p>
          </>
        ) : (
          <p className="ap-muted">Off. Members are scanned by officers only.</p>
        )}
        <div className="ap-actions">
          <button className="sm" onClick={toggle}>
            {data.self_checkin ? "Turn off" : "Turn on"}
          </button>
          {data.self_checkin && (
            <button className="sm btn-line" onClick={() => window.print()}>
              Print poster
            </button>
          )}
        </div>
      </section>
      <section className="ap-panel ap-noprint">
        <h2>More tools</h2>
        <label className="ap-extra">
          Fine for an unexcused absence
          <input
            type="number"
            min={0}
            step="1"
            value={fine ?? String(data.fine)}
            onChange={(e) => setFine(e.target.value)}
          />
        </label>
        <div className="ap-actions">
          <button className="sm btn-line" onClick={saveFine}>
            Save fine
          </button>
          <button className="sm btn-line" onClick={addRoster}>
            Add member list
          </button>
          <button className="sm btn-line" onClick={email} disabled={busy}>
            {busy ? "Sending…" : "Email reminders"}
          </button>
        </div>
        {msg && (
          <p className="ap-ok" role="status">
            {msg}
          </p>
        )}
      </section>
    </div>
  );
}
