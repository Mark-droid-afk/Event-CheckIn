"use client";
import { useCallback, useEffect, useState } from "react";
import { db } from "@/lib/supabase";
import Stars from "./Stars";
import FeedbackForm from "./FeedbackForm";
type Row = { id: string; name: string; role: string; message: string; rating: number; approved: boolean; created_at: string };
export default function FeedbackAdmin() {
  const [rows, setRows] = useState<Row[]>([]), [tab, setTab] = useState<"all" | "waiting" | "shown">("all");
  const [sure, setSure] = useState(""), [err, setErr] = useState("");
  const load = useCallback(async () => {
    const r = await db.from("feedback").select().order("created_at", { ascending: false });
    if (r.error) return setErr("Could not load feedback.");
    setErr(""); setRows(r.data ?? []);
  }, []);
  useEffect(() => { load(); }, [load]);
  const toggle = async (f: Row) => { const r = await db.from("feedback").update({ approved: !f.approved }).eq("id", f.id); if (r.error) setErr("Could not update."); load(); };
  const remove = async (id: string) => { const r = await db.from("feedback").delete().eq("id", id); if (r.error) setErr("Could not delete."); setSure(""); load(); };
  const shown = rows.filter(f => tab === "all" || (tab === "shown") === f.approved);
  const avg = rows.length ? (rows.reduce((s, f) => s + f.rating, 0) / rows.length).toFixed(1) : "-";
  const tabs: ["all" | "waiting" | "shown", string][] = [["all", "All"], ["waiting", "Waiting"], ["shown", "On home page"]];
  return (
    <div className="fb-grid fb-page">
      <section className="tile">
        <h2>Feedback</h2>
        <div className="fb-stats"><span><b>{rows.length}</b> total</span><span><b>{rows.filter(f => !f.approved).length}</b> waiting</span><span><b>{avg}</b> average rating</span></div>
        <div className="fb-tabs">{tabs.map(([k, l]) => <button key={k} className={`sm ${tab === k ? "" : "btn-line"}`} onClick={() => setTab(k)}>{l}</button>)}</div>
        <p className="err" role="alert">{err}</p>
        {!shown.length && <p className="hint">Nothing here yet.</p>}
        {shown.map(f => (
          <div key={f.id} className="fb-row">
            <div className="grow">
              <Stars value={f.rating} />
              <p>{f.message}</p>
              <small className="hint">{f.name} · {f.role} · {new Date(f.created_at).toLocaleDateString()}</small>
            </div>
            <span className={`chip ${f.approved ? "on" : ""}`}>{f.approved ? "On home page" : "Waiting"}</span>
            <div className="fb-actions">
              <button className="sm" onClick={() => toggle(f)}>{f.approved ? "Hide" : "Approve"}</button>
              {sure === f.id
                ? <button className="sm danger" onClick={() => remove(f.id)}>Confirm delete</button>
                : <button className="sm btn-line" onClick={() => setSure(f.id)}>Delete</button>}
            </div>
          </div>
        ))}
      </section>
      <FeedbackForm />
    </div>
  );
}