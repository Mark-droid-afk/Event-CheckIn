"use client";
import { useCached } from "@/features/live/cache";
import { useCallback, useEffect, useState } from "react";
import { db } from "@/lib/supabase";
import { RULES, clean } from "@/lib/validation";
import { useCurrentProfile } from "@/features/auth/ProfileContext";
import type { Profile, Role } from "@/features/auth/useProfile";
import PageHead from "@/features/shell/PageHead";
import AdminOnly from "@/features/shell/AdminOnly";
import { ListSkeleton } from "@/features/shell/Skeleton";
import Icon from "@/features/ui/Icon";
import Stat from "@/features/dashboard/Stat";
import { BarChart, RingPanel } from "@/features/dashboard/charts";
import { countBy } from "@/features/dashboard/domain";
import { useLive } from "@/features/live/useLive";
import { useConfirm } from "@/features/ui/ConfirmProvider";
import AddOfficerModal from "./AddOfficerModal";
import { setRole } from "./data/officerRepository";

type Row = Profile & { created_at: string };
type Filter = "all" | Role;
const FILTERS: [Filter, string][] = [
  ["all", "Everyone"],
  ["pending", "Waiting"],
  ["officer", "Officers"],
  ["admin", "Admins"],
];

function OfficerTable({ meId }: { meId: string }) {
  const confirm = useConfirm();
  const [rows, setRows] = useCached<Row[] | null>("officers", null);
  const [filter, setFilter] = useState<Filter>("all");
  const [q, setQ] = useState("");
  const [adding, setAdding] = useState(false);
  const [msg, setMsg] = useState("");
  const [err, setErr] = useState("");

  const load = useCallback(async () => {
    const r = await db
      .from("profiles")
      .select("id,email,full_name,role,created_at")
      .order("created_at", { ascending: false });
    if (r.error) return setErr("Could not load accounts.");
    setErr("");
    setRows((r.data ?? []) as Row[]);
  }, []);
  useEffect(() => {
    load();
  }, [load]);
  useLive(["profiles"], load);

  const change = async (p: Row, role: Role, title: string, danger = false) => {
    if (
      !(await confirm({
        title: `${title}?`,
        message: `This changes what ${p.full_name || p.email} can do.`,
        action: title,
        danger,
      }))
    )
      return;
    if (!(await setRole(p.id, role))) setErr("Could not change that role.");
    load();
    window.dispatchEvent(new Event("gp:badges"));
  };

  if (rows === null && !err) return <ListSkeleton />;
  const everyone = rows ?? [];
  const all = everyone.filter((r) => r.role !== "member"); // members have their own page
  const of = (role: Role) => all.filter((r) => r.role === role).length;
  const needle = q.trim().toLowerCase();
  // people waiting for approval stay on top, then the newest accounts
  const shown = all
    .filter(
      (r) => (filter === "all" || r.role === filter) && `${r.full_name} ${r.email}`.toLowerCase().includes(needle),
    )
    .sort((a, b) => Number(b.role === "pending") - Number(a.role === "pending"));
  const joined = countBy(
    all,
    (r) => new Date(r.created_at).toLocaleDateString(undefined, { month: "short", year: "numeric" }),
    6,
  );

  return (
    <>
      <PageHead title="Officers">
        <button
          className="btn"
          onClick={() => {
            setMsg("");
            setAdding(true);
          }}
        >
          <Icon name="plus" size={18} />
          Add officer
        </button>
      </PageHead>
      {adding && (
        <AddOfficerModal
          accounts={everyone.filter((r) => r.role === "pending" || r.role === "member")}
          onClose={() => setAdding(false)}
          onAdded={(m) => {
            setAdding(false);
            setMsg(m);
            load();
          }}
        />
      )}

      <div className="ap-stats">
        <Stat value={all.length} label="Accounts" accent="var(--cyan)" />
        <Stat value={of("admin")} label="Admins" accent="#d8b4fe" />
        <Stat value={of("officer")} label="Officers" />
        <Stat value={of("pending")} label="Waiting" accent="#ffe08a" />
      </div>
      <div className="ap-grid">
        <section className="ap-panel ap-span-4">
          <h2>Approved</h2>
          <RingPanel value={all.length - of("pending")} total={all.length} done="Approved" rest="Waiting" />
        </section>
        <section className="ap-panel ap-span-4">
          <h2>Roles</h2>
          <BarChart
            data={[
              { label: "Admin", value: of("admin") },
              { label: "Officer", value: of("officer") },
              { label: "Waiting", value: of("pending") },
            ]}
          />
        </section>
        <section className="ap-panel ap-span-4">
          <h2>Joined by month</h2>
          {joined.length ? <BarChart data={joined} /> : <p className="ap-empty">No accounts yet.</p>}
        </section>
      </div>

      <section className="ap-panel">
        <div className="ap-toolbar">
          <input
            type="search"
            aria-label="Search officers"
            placeholder="Search name or email"
            value={q}
            maxLength={RULES.search.max}
            onChange={(e) => setQ(clean(e.target.value, RULES.search))}
          />
        </div>
        <div className="ap-filters">
          {FILTERS.map(([key, label]) => (
            <button key={key} className={`ap-tab ${filter === key ? "on" : ""}`} onClick={() => setFilter(key)}>
              {label}
            </button>
          ))}
        </div>
        {msg && (
          <p className="ap-ok" role="status">
            {msg}
          </p>
        )}
        {err && (
          <p className="err" role="alert">
            {err}
          </p>
        )}
        {!shown.length ? (
          <p className="ap-empty">No accounts match.</p>
        ) : (
          shown.map((p) => (
            <div key={p.id} className="ap-fbrow">
              <div className="grow">
                <b>{p.full_name || "No name given"}</b>
                <br />
                <small className="ap-muted">
                  {p.email} · joined {new Date(p.created_at).toLocaleDateString()}
                </small>
              </div>
              <span className={`ap-chip ${p.role}`}>{p.role}</span>
              <div className="ap-actions">
                {p.id === meId ? (
                  <small className="ap-muted">This is you</small>
                ) : (
                  <>
                    {p.role === "pending" && (
                      <button className="sm" onClick={() => change(p, "officer", "Approve")}>
                        Approve
                      </button>
                    )}
                    {p.role === "pending" && (
                      <button className="sm btn-line" onClick={() => change(p, "member", "Make member")}>
                        Make member
                      </button>
                    )}
                    {p.role === "officer" && (
                      <button className="sm btn-line" onClick={() => change(p, "admin", "Make admin")}>
                        Make admin
                      </button>
                    )}
                    {p.role === "admin" && (
                      <button className="sm btn-line" onClick={() => change(p, "officer", "Remove admin", true)}>
                        Remove admin
                      </button>
                    )}
                    {p.role === "officer" && (
                      <button className="sm btn-line" onClick={() => change(p, "pending", "Remove access", true)}>
                        Remove access
                      </button>
                    )}
                  </>
                )}
              </div>
            </div>
          ))
        )}
      </section>
    </>
  );
}

export default function OfficerList() {
  const me = useCurrentProfile();
  return me.role === "admin" ? <OfficerTable meId={me.id} /> : <AdminOnly title="Officers" />;
}
