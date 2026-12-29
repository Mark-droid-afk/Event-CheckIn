"use client";
import { useCallback, useEffect, useState } from "react";
import { db } from "@/lib/supabase";
import { useCurrentProfile } from "@/features/auth/ProfileContext";
import PageHead from "@/features/shell/PageHead";
import AdminOnly from "@/features/shell/AdminOnly";
import { ListSkeleton } from "@/features/shell/Skeleton";

type Entry = { id: number; actor: string; action: string; created_at: string };

function Log() {
  const [rows, setRows] = useState<Entry[] | null>(null);
  const [err, setErr] = useState("");

  const load = useCallback(async () => {
    const r = await db.from("activity_log").select("id,actor,action,created_at").order("id", { ascending: false }).limit(100);
    if (r.error) return setErr("Could not load the activity log.");
    setErr("");
    setRows((r.data ?? []) as Entry[]);
  }, []);
  useEffect(() => { load(); }, [load]);

  if (rows === null && !err) return <ListSkeleton rows={6} />;
  return (
    <>
      <PageHead title="Activity log" note="The last 100 actions">
        <button className="btn btn-line sm" onClick={load}>Refresh</button>
      </PageHead>
      <section className="ap-panel">
        {err && <p className="err" role="alert">{err}</p>}
        {!rows?.length ? <p className="ap-empty">Nothing has happened yet.</p> : (
          <ul className="ap-list">
            {(rows ?? []).map(e => (
              <li key={e.id}>
                <div><b>{e.action}</b><br /><small className="ap-muted">{e.actor}</small></div>
                <small>{new Date(e.created_at).toLocaleString()}</small>
              </li>
            ))}
          </ul>
        )}
      </section>
    </>
  );
}

export default function ActivityList() {
  return useCurrentProfile().role === "admin" ? <Log /> : <AdminOnly title="Activity log" />;
} 