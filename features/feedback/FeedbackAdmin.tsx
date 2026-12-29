"use client";
import { useCached } from "@/features/live/cache";
import { useCallback, useEffect, useState } from "react";
import { db } from "@/lib/supabase";
import Icon from "@/features/ui/Icon";
import PageHead from "@/features/shell/PageHead";
import { ListSkeleton } from "@/features/shell/Skeleton";
import Stat from "@/features/dashboard/Stat";
import Stars from "./Stars";
import AiButton from "@/features/ai/AiButton";
import { RULES, clean } from "@/lib/validation";
import { BarChart, RingPanel } from "@/features/dashboard/charts";
import { countBy } from "@/features/dashboard/domain";
import { useLive } from "@/features/live/useLive";
import { useConfirm } from "@/features/ui/ConfirmProvider";
import { SORTS, arrange, type Feedback as Row, type Sort } from "./domain";

type Tab = "all" | "waiting" | "shown";
const TABS: [Tab, string][] = [
  ["all", "All"],
  ["waiting", "Waiting"],
  ["shown", "On home page"],
];
const refreshBadges = () => window.dispatchEvent(new Event("gp:badges"));

export default function FeedbackAdmin() {
  const [rows, setRows] = useCached<Row[] | null>("feedback", null);
  const [tab, setTab] = useState<Tab>("all");
  const confirm = useConfirm();
  const [q, setQ] = useState("");
  const [sort, setSort] = useState<Sort>("new");
  const [rating, setRating] = useState(0);
  const [err, setErr] = useState("");
  const [copied, setCopied] = useState(false);

  const load = useCallback(async () => {
    const r = await db.from("feedback").select().order("created_at", { ascending: false });
    if (r.error) return setErr("Could not load feedback.");
    setErr("");
    setRows((r.data ?? []) as Row[]);
  }, []);
  useEffect(() => {
    load();
  }, [load]);
  useLive(["feedback"], load);

  const toggle = async (f: Row) => {
    const word = f.approved ? "Hide" : "Approve";
    if (
      !(await confirm({
        title: `${word} feedback?`,
        message: f.approved
          ? `${f.name}'s feedback leaves the home page.`
          : `${f.name}'s feedback appears on the home page.`,
        action: word,
      }))
    )
      return;
    const r = await db.from("feedback").update({ approved: !f.approved }).eq("id", f.id);
    if (r.error) setErr("Could not update that feedback.");
    load();
    refreshBadges();
  };
  const remove = async (f: Row) => {
    if (
      !(await confirm({
        title: "Delete feedback?",
        message: `${f.name}'s feedback will be removed for good.`,
        action: "Delete",
        danger: true,
      }))
    )
      return;
    const r = await db.from("feedback").delete().eq("id", f.id);
    if (r.error) setErr("Could not delete that feedback.");
    load();
    refreshBadges();
  };
  const copyLink = async () => {
    try {
      await navigator.clipboard.writeText(`${window.location.origin}/feedback`);
      setCopied(true);
      setTimeout(() => setCopied(false), 2000);
    } catch {
      setErr("Could not copy the link.");
    }
  };

  if (rows === null && !err) return <ListSkeleton />;
  const all = rows ?? [];
  const shown = arrange(
    all.filter((f) => tab === "all" || (tab === "shown") === f.approved),
    q,
    rating,
    sort,
  );
  const approved = all.filter((f) => f.approved).length;
  const stars = [5, 4, 3, 2, 1].map((n) => ({ label: `${n} star`, value: all.filter((f) => f.rating === n).length }));
  const average = all.length ? (all.reduce((s, f) => s + f.rating, 0) / all.length).toFixed(1) : "-";

  return (
    <>
      <PageHead title="Feedback">
        <button className="btn btn-line sm" onClick={copyLink}>
          <Icon name="link" size={16} /> {copied ? "Link copied" : "Copy form link"}
        </button>
      </PageHead>
      <div className="ap-stats">
        <Stat value={all.length} label="Total" />
        <Stat value={all.filter((f) => !f.approved).length} label="Waiting" accent="#ffe08a" />
        <Stat value={average} label="Average rating" accent="var(--coral)" />
      </div>
      <section className="ap-panel">
        <h2>AI summary</h2>
        <AiButton
          task="feedback"
          label="Summarize feedback"
          hint="Sends the ratings and messages, without names, to the AI service."
        />
      </section>
      <div className="ap-grid">
        <section className="ap-panel ap-span-5">
          <h2>Ratings</h2>
          <BarChart data={stars} />
        </section>
        <section className="ap-panel ap-span-3">
          <h2>Who sends it</h2>
          {all.length ? <BarChart data={countBy(all, (f) => f.role)} /> : <p className="ap-empty">No data yet.</p>}
        </section>
        <section className="ap-panel ap-span-4">
          <h2>Reviewed</h2>
          <RingPanel value={approved} total={all.length} done="On home page" rest="Waiting" />
        </section>
      </div>
      <section className="ap-panel">
        <div className="ap-toolbar">
          <input
            type="search"
            aria-label="Search feedback"
            placeholder="Search name, role or message"
            value={q}
            maxLength={RULES.search.max}
            onChange={(e) => setQ(clean(e.target.value, RULES.search))}
          />
          <select aria-label="Sort feedback" value={sort} onChange={(e) => setSort(e.target.value as Sort)}>
            {SORTS.map(([key, label]) => (
              <option key={key} value={key}>
                {label}
              </option>
            ))}
          </select>
          <select aria-label="Filter by rating" value={rating} onChange={(e) => setRating(Number(e.target.value))}>
            <option value={0}>All ratings</option>
            {[5, 4, 3, 2, 1].map((n) => (
              <option key={n} value={n}>
                {n} star
              </option>
            ))}
          </select>
        </div>
        <div className="ap-filters">
          {TABS.map(([key, label]) => (
            <button key={key} className={`ap-tab ${tab === key ? "on" : ""}`} onClick={() => setTab(key)}>
              {label}
            </button>
          ))}
        </div>
        {err && (
          <p className="err" role="alert">
            {err}
          </p>
        )}
        {!shown.length ? (
          <p className="ap-empty">Nothing here yet.</p>
        ) : (
          shown.map((f) => (
            <div key={f.id} className="ap-fbrow">
              <div className="grow">
                <Stars value={f.rating} />
                <p>{f.message}</p>
                <small className="ap-muted">
                  {f.name} · {f.role} ·{" "}
                  {new Date(f.created_at).toLocaleString([], { dateStyle: "medium", timeStyle: "short" })}
                </small>
              </div>
              <span className={`ap-chip ${f.approved ? "on" : "pending"}`}>
                {f.approved ? "On home page" : "Waiting"}
              </span>
              <div className="ap-actions">
                <button className="sm" onClick={() => toggle(f)}>
                  {f.approved ? "Hide" : "Approve"}
                </button>
                <button className="sm btn-line" onClick={() => remove(f)}>
                  Delete
                </button>
              </div>
            </div>
          ))
        )}
      </section>
    </>
  );
}
