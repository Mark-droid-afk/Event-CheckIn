"use client";
import { useCallback, useEffect, useState } from "react";
import { db } from "@/lib/supabase";
import { useCurrentProfile } from "@/features/auth/ProfileContext";
import type { Profile, Role } from "@/features/auth/useProfile";
import PageHead from "@/features/shell/PageHead";
import AdminOnly from "@/features/shell/AdminOnly";
import { ListSkeleton } from "@/features/shell/Skeleton";

type Row = Profile & { created_at: string };
type Tab = "pending" | "all";

function OfficerTable({ meId }: { meId: string }) {
  const [rows, setRows] = useState<Row[] | null>(null);
  const [tab, setTab] = useState<Tab>("pending");
  const [sure, setSure] = useState("");
  const [err, setErr] = useState("");

  const load = useCallback(async () => {
    const r = await db.from("profiles").select("id,email,full_name,role,created_at").order("created_at", { ascending: false });
    if (r.error) return setErr("Could not load accounts.");
    setErr("");
    setRows((r.data ?? []) as Row[]);
  }, []);
  useEffect(() => { load(); }, [load]);

  const setRole = async (id: string, role: Role) => {
    const r = await db.from("profiles").update({ role }).eq("id", id);
    if (r.error) setErr("Could not change that role.");
    setSure("");
    load();
    window.dispatchEvent(new Event("gp:badges"));
  };

  if (rows === null && !err) return <ListSkeleton />;
  const waiting = (rows ?? []).filter(r => r.role === "pending").length;
  const shown = (rows ?? []).filter(r => tab === "all" || r.role === "pending");

  return (
    <>
      <PageHead title="Officers" note="Approve who can use GatePass" />
      <section className="ap-panel">
        <div className="ap-filters">
          <button className={`ap-tab ${tab === "pending" ? "on" : ""}`} onClick={() => setTab("pending")}>Waiting ({waiting})</button>
          <button className={`ap-tab ${tab === "all" ? "on" : ""}`} onClick={() => setTab("all")}>Everyone</button>
        </div>
        {err && <p className="err" role="alert">{err}</p>}
        {!shown.length ? <p className="ap-empty">No accounts waiting for approval.</p> : shown.map(p => (
          <div key={p.id} className="ap-fbrow">
            <div className="grow"><b>{p.full_name || "No name given"}</b><br /><small className="ap-muted">{p.email} · joined {new Date(p.created_at).toLocaleDateString()}</small></div>
            <span className={`ap-chip ${p.role}`}>{p.role}</span>
            <div className="ap-actions">
              {p.id === meId ? <small className="ap-muted">This is you</small> : <>
                {p.role === "pending" && <button className="sm" onClick={() => setRole(p.id, "officer")}>Approve</button>}
                {p.role === "officer" && <button className="sm btn-line" onClick={() => setRole(p.id, "admin")}>Make admin</button>}
                {p.role !== "pending" && (sure === p.id
                  ? <button className="sm danger" onClick={() => setRole(p.id, p.role === "admin" ? "officer" : "pending")}>Confirm</button>
                  : <button className="sm btn-line" onClick={() => setSure(p.id)}>{p.role === "admin" ? "Remove admin" : "Remove access"}</button>)}
              </>}
            </div>
          </div>
        ))}
      </section>
    </>
  );
}

export default function OfficerList() {
  const me = useCurrentProfile();
  return me.role === "admin" ? <OfficerTable meId={me.id} /> : <AdminOnly title="Officers" />;
}