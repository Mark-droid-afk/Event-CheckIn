"use client";
import { useCached } from "@/features/live/cache";
import { useCallback, useEffect, useState } from "react";
import { db } from "@/lib/supabase";
import { RULES, clean } from "@/lib/validation";
import ExportButton from "@/features/export/ExportButton";
import { useCurrentProfile } from "@/features/auth/ProfileContext";
import PageHead from "@/features/shell/PageHead";
import AdminOnly from "@/features/shell/AdminOnly";
import { ListSkeleton } from "@/features/shell/Skeleton";
import Stat from "@/features/dashboard/Stat";
import { BarChart } from "@/features/dashboard/charts";
import { countBy } from "@/features/dashboard/domain";
import { useLive } from "@/features/live/useLive";

type Entry = { id: number; actor: string; action: string; created_at: string };
const day = (iso: string | number) => new Date(iso).toLocaleDateString("en-CA");

function lastSevenDays(rows: Entry[]) {
  return Array.from({ length: 7 }, (_, i) => {
    const d = new Date(Date.now() - (6 - i) * 86_400_000);
    return {
      label: d.toLocaleDateString(undefined, { weekday: "short" }),
      value: rows.filter((r) => day(r.created_at) === day(d.getTime())).length,
    };
  });
}

function Log() {
  const [rows, setRows] = useCached<Entry[] | null>("activity", null);
  const [q, setQ] = useState("");
  const [actor, setActor] = useState("");
  const [order, setOrder] = useState("latest");
  const [err, setErr] = useState("");

  const load = useCallback(async () => {
    const r = await db
      .from("activity_log")
      .select("id,actor,action,created_at")
      .order("id", { ascending: false })
      .limit(500);
    if (r.error) return setErr("Could not load the activity log.");
    setErr("");
    setRows((r.data ?? []) as Entry[]);
  }, []);
  useEffect(() => {
    load();
  }, [load]);
  useLive(["activity_log"], load);

  if (rows === null && !err) return <ListSkeleton rows={6} />;
  const all = rows ?? [];
  const actors = [...new Set(all.map((r) => r.actor))];
  const needle = q.trim().toLowerCase();
  const found = all.filter(
    (r) => (!actor || r.actor === actor) && `${r.actor} ${r.action}`.toLowerCase().includes(needle),
  );
  const shown = order === "oldest" ? [...found].reverse() : found;

  return (
    <>
      <PageHead title="Activity log">
        <ExportButton
          disabled={!shown.length}
          report={() => ({
            title: "Activity log",
            description: "Actions recorded by the system",
            columns: [
              { key: "when", label: "Date and time", width: 24 },
              { key: "actor", label: "Person", width: 26 },
              { key: "action", label: "Action", width: 60 },
            ],
            rows: shown.map((r) => ({
              when: new Date(r.created_at).toLocaleString(),
              actor: r.actor,
              action: r.action,
            })),
          })}
        />
      </PageHead>
      <div className="ap-stats">
        <Stat value={all.length} label="Actions" accent="var(--cyan)" />
        <Stat
          value={all.filter((r) => day(r.created_at) === day(Date.now())).length}
          label="Today"
          accent="var(--coral)"
        />
        <Stat value={actors.length} label="People" />
      </div>
      <div className="ap-grid">
        <section className="ap-panel ap-span-7">
          <h2>Last 7 days</h2>
          <BarChart data={lastSevenDays(all)} />
        </section>
        <section className="ap-panel ap-span-5">
          <h2>Most active</h2>
          {all.length ? <BarChart data={countBy(all, (r) => r.actor, 5)} /> : <p className="ap-empty">No data yet.</p>}
        </section>
      </div>
      <section className="ap-panel">
        <div className="ap-toolbar">
          <input
            type="search"
            aria-label="Search activity"
            placeholder="Search actions"
            value={q}
            maxLength={RULES.search.max}
            onChange={(e) => setQ(clean(e.target.value, RULES.search))}
          />
          <select aria-label="Filter by person" value={actor} onChange={(e) => setActor(e.target.value)}>
            <option value="">Everyone</option>
            {actors.map((a) => (
              <option key={a}>{a}</option>
            ))}
          </select>
          <select aria-label="Sort" value={order} onChange={(e) => setOrder(e.target.value)}>
            <option value="latest">Latest to oldest</option>
            <option value="oldest">Oldest to latest</option>
          </select>
        </div>
        {err && (
          <p className="err" role="alert">
            {err}
          </p>
        )}
        {!shown.length ? (
          <p className="ap-empty">{all.length ? "Nothing matches." : "Nothing has happened yet."}</p>
        ) : (
          <ul className="ap-list">
            {shown.slice(0, 100).map((e) => (
              <li key={e.id}>
                <div>
                  <b>{e.action}</b>
                  <br />
                  <small className="ap-muted">{e.actor}</small>
                </div>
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
