"use client";
import { useState } from "react";
import { db } from "@/lib/supabase";
import { RULES, clean } from "@/lib/validation";
import { fetchAll } from "@/lib/fetchAll";
import { shortDate } from "@/lib/format";
import PageHead from "@/features/shell/PageHead";
import { ListSkeleton } from "@/features/shell/Skeleton";
import Stat from "@/features/dashboard/Stat";
import { BarChart, RingPanel } from "@/features/dashboard/charts";
import { useQuery } from "@/features/live/useQuery";
import { useConfirm } from "@/features/ui/ConfirmProvider";
import { useCurrentProfile } from "@/features/auth/ProfileContext";
import { setRole } from "@/features/officers/data/officerRepository";
import ExportButton from "@/features/export/ExportButton";
import RosterPanel from "@/features/roster/RosterPanel";
import { fetchPeople, type Person } from "./data";

type Seat = { member_id: string | null; checked_in_at: string | null };

export default function MembersAdmin() {
  const admin = useCurrentProfile().role === "admin";
  const confirm = useConfirm();
  const { data, error, reload } = useQuery(
    async () => {
      const [people, seats] = await Promise.all([
        fetchPeople(),
        fetchAll<Seat>((from, to) =>
          db
            .from("attendees")
            .select("member_id,checked_in_at")
            .not("member_id", "is", null)
            .order("id")
            .range(from, to),
        ),
      ]);
      return { people, seats };
    },
    ["profiles", "attendees"],
    "members",
  );
  const [q, setQ] = useState("");
  const [sort, setSort] = useState("newest");
  const [msg, setMsg] = useState("");

  if (!data)
    return error ? <p className="ap-empty">Could not load members. Run the 004 database script.</p> : <ListSkeleton />;
  const members = data.people
    .filter((p) => p.role === "member")
    .map((p) => {
      const mine = data.seats.filter((s) => s.member_id === p.id);
      const attended = mine.filter((s) => s.checked_in_at).length;
      return { ...p, joined: mine.length, attended };
    });
  const needle = q.trim().toLowerCase();
  const shown = members
    .filter((m) => `${m.full_name} ${m.email} ${m.organization}`.toLowerCase().includes(needle))
    .sort((a, b) =>
      sort === "name"
        ? (a.full_name || a.email).localeCompare(b.full_name || b.email)
        : sort === "attended"
          ? b.attended - a.attended
          : b.created_at.localeCompare(a.created_at),
    );
  const joined = members.reduce((n, m) => n + m.joined, 0);
  const attended = members.reduce((n, m) => n + m.attended, 0);
  const top = [...members]
    .sort((a, b) => b.attended - a.attended)
    .slice(0, 6)
    .filter((m) => m.attended)
    .map((m) => ({ label: m.full_name || m.email, value: m.attended }));

  const promote = async (p: Person) => {
    if (
      !(await confirm({
        title: "Make officer?",
        message: `${p.full_name || p.email} will be able to manage events.`,
        action: "Make officer",
      }))
    )
      return;
    setMsg((await setRole(p.id, "officer")) ? "" : "Could not change that account.");
    reload();
  };

  return (
    <>
      <PageHead title="Members">
        <ExportButton
          className="btn btn-line"
          disabled={!shown.length}
          report={() => ({
            title: "Members",
            description: "Members with an account and their attendance",
            columns: [
              { key: "name", label: "Name", width: 28 },
              { key: "email", label: "Email", width: 32 },
              { key: "org", label: "Organization", width: 18 },
              { key: "joined", label: "Registered", align: "right" },
              { key: "attended", label: "Attended", align: "right" },
            ],
            rows: shown.map((m) => ({
              name: m.full_name,
              email: m.email,
              org: m.organization,
              joined: m.joined,
              attended: m.attended,
            })),
          })}
        />
      </PageHead>
      <div className="ap-stats">
        <Stat value={members.length} label="Members" accent="var(--cyan)" />
        <Stat value={joined} label="Registrations" />
        <Stat value={attended} label="Attended" accent="var(--coral)" />
        <Stat value={members.filter((m) => !m.joined).length} label="Not joined yet" accent="#ffe08a" />
      </div>
      <div className="ap-grid">
        <section className="ap-panel ap-span-4 ap-rate">
          <h2>Show-up rate</h2>
          <RingPanel value={attended} total={joined} done="Attended" rest="Did not / not yet" />
        </section>
        <section className="ap-panel ap-span-8">
          <h2>Most active members</h2>
          {top.length ? <BarChart data={top} /> : <p className="ap-empty">No attendance yet.</p>}
        </section>
      </div>
      <section className="ap-panel">
        <div className="ap-toolbar">
          <input
            type="search"
            aria-label="Search members"
            placeholder="Search name, email or organization"
            value={q}
            maxLength={RULES.search.max}
            onChange={(e) => setQ(clean(e.target.value, RULES.search))}
          />
          <select aria-label="Sort members" value={sort} onChange={(e) => setSort(e.target.value)}>
            <option value="newest">Newest first</option>
            <option value="attended">Most attended</option>
            <option value="name">Name A to Z</option>
          </select>
        </div>
        {msg && (
          <p className="err" role="alert">
            {msg}
          </p>
        )}
        {!shown.length ? (
          <p className="ap-empty">No members yet. Students join from the sign up page.</p>
        ) : (
          shown.map((m) => (
            <div key={m.id} className="ap-fbrow">
              <div className="grow">
                <b>{m.full_name || "No name given"}</b>
                <br />
                <small className="ap-muted">
                  {[m.email, m.organization, `since ${shortDate(m.created_at)}`].filter(Boolean).join(" · ")}
                </small>
              </div>
              <span className="ap-muted">
                {m.attended} attended of {m.joined}
              </span>
              {admin && (
                <button className="sm btn-line" onClick={() => promote(m)}>
                  Make officer
                </button>
              )}
            </div>
          ))
        )}
      </section>
      <RosterPanel />
    </>
  );
}
