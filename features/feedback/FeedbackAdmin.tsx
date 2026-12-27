"use client";
import { useCallback, useEffect, useState } from "react";
import { db } from "@/lib/supabase";
import Icon from "@/features/ui/Icon";
import PageHead from "@/features/shell/PageHead";
import { ListSkeleton } from "@/features/shell/Skeleton";
import Stat from "@/features/dashboard/Stat";
import Stars from "./Stars";

type Row = { id: string; name: string; role: string; message: string; rating: number; approved: boolean; created_at: string };
type Tab = "all" | "waiting" | "shown";
const TABS: [Tab, string][] = [["all", "All"], ["waiting", "Waiting"], ["shown", "On home page"]];
const refreshBadges = () => window.dispatchEvent(new Event("gp:badges"));

export default function FeedbackAdmin() {
  const [rows, setRows] = useState<Row[] | null>(null);
  const [tab, setTab] = useState<Tab>("all");
  const [sure, setSure] = useState("");
  const [err, setErr] = useState("");
  const [copied, setCopied] = useState(false);

  const load = useCallback(async () => {
    const r = await db.from("feedback").select().order("created_at", { ascending: false });
    if (r.error) return setErr("Could not load feedback.");
    setErr("");
    setRows((r.data ?? []) as Row[]);
  }, []);
  useEffect(() => { load(); }, [load]);

  const toggle = async (f: Row) => {
    const r = await db.from("feedback").update({ approved: !f.approved }).eq("id", f.id);
    if (r.error) setErr("Could not update that feedback.");
    load(); refreshBadges();
  };
  const remove = async (id: string) => {
    const r = await db.from("feedback").delete().eq("id", id);
    if (r.error) setErr("Could not delete that feedback.");
    setSure("");
    load(); refreshBadges();
  };
  const copyLink = async () => {
    try { await navigator.clipboard.writeText(`${window.location.origin}/feedback`); setCopied(true); setTimeout(() => setCopied(false), 2000); } catch { setErr("Could not copy the link."); }
  };

  if (rows === null && !err) return <ListSkeleton />;
  const all = rows ?? [];
  const shown = all.filter(f => tab === "all" || (tab === "shown") === f.approved);
  const average = all.length ? (all.reduce((s, f) => s + f.rating, 0) / all.length).toFixed(1) : "-";

  return (
    <>
      <PageHead title="Feedback" note="Review what people send">
        <button className="btn btn-line sm" onClick={copyLink}><Icon name="link" size={16} /> {copied ? "Link copied" : "Copy form link"}</button>
      </PageHead>
      <div className="ap-stats">
        <Stat value={all.length} label="Total" />
        <Stat value={all.filter(f => !f.approved).length} label="Waiting" accent="#ffe08a" />
        <Stat value={average} label="Average rating" accent="var(--coral)" />
      </div>
      <section className="ap-panel">
        <div className="ap-filters">
          {TABS.map(([key, label]) => <button key={key} className={`ap-tab ${tab === key ? "on" : ""}`} onClick={() => setTab(key)}>{label}</button>)}
        </div>
        {err && <p className="err" role="alert">{err}</p>}
        {!shown.length ? <p className="ap-empty">Nothing here yet.</p> : shown.map(f => (
          <div key={f.id} className="ap-fbrow">
            <div className="grow">
              <Stars value={f.rating} />
              <p>{f.message}</p>
              <small className="ap-muted">{f.name} · {f.role} · {new Date(f.created_at).toLocaleDateString()}</small>
            </div>
            <span className={`ap-chip ${f.approved ? "on" : "pending"}`}>{f.approved ? "On home page" : "Waiting"}</span>
            <div className="ap-actions">
              <button className="sm" onClick={() => toggle(f)}>{f.approved ? "Hide" : "Approve"}</button>
              {sure === f.id
                ? <button className="sm danger" onClick={() => remove(f.id)}>Confirm delete</button>
                : <button className="sm btn-line" onClick={() => setSure(f.id)}>Delete</button>}
            </div>
          </div>
        ))}
      </section>
    </>
  );
}