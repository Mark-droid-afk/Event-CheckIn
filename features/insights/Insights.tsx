"use client";
import { useState } from "react";
import { db } from "@/lib/supabase";
import { shortDate } from "@/lib/format";
import { useQuery } from "@/features/live/useQuery";
import PageHead from "@/features/shell/PageHead";
import { ListSkeleton } from "@/features/shell/Skeleton";
import Stat from "@/features/dashboard/Stat";
import { BarChart } from "@/features/dashboard/charts";
import ExportButton from "@/features/export/ExportButton";
import { todayISO } from "@/features/events/status";
import AiButton from "@/features/ai/AiButton";
import { atRisk, eventRates, findings, forecast, sectionTrends, trend, upcomingForecasts } from "./domain";
import { fetchRecords } from "./records";

const CATEGORY_NONE = "Any category";

export default function Insights() {
  const { data, error } = useQuery(() => fetchRecords(db), ["events", "attendees", "excuses"], "insights");
  const [category, setCategory] = useState("");
  const [people, setPeople] = useState("100");

  if (!data)
    return error ? (
      <p className="ap-empty">
        Could not load the insights. Check your connection and that the 005 database script was run.
      </p>
    ) : (
      <ListSkeleton />
    );

  const today = todayISO();
  const rates = eventRates(data, today);
  const recent = trend(rates).recent;
  const risk = atRisk(data, today);
  const sections = sectionTrends(data, today);
  const upcoming = upcomingForecasts(data, today);
  const categories = [...new Set(data.events.map((e) => e.category).filter((c): c is string => !!c))].sort();
  const count = Math.min(100000, Math.max(0, Math.floor(Number(people) || 0)));
  const plan = forecast(rates, category, count);

  return (
    <>
      <PageHead title="AI insights" />
      <div className="ap-stats">
        <Stat value={recent === null ? "-" : `${recent}%`} label="Recent attendance" accent="var(--cyan)" />
        <Stat value={rates.length} label="Events studied" />
        <Stat value={risk.length} label="At risk" accent="var(--coral)" />
      </div>

      <section className="ap-panel">
        <h2>What stands out</h2>
        <ul className="ap-findings">
          {findings(data, today).map((f) => (
            <li key={f}>{f}</li>
          ))}
        </ul>
        <AiButton task="summary" label="Write a summary with AI" />
      </section>

      <div className="ap-grid">
        <section className="ap-panel ap-span-6">
          <h2>Upcoming turnout</h2>
          {!upcoming.length ? (
            <p className="ap-empty">No upcoming events.</p>
          ) : (
            <ul className="ap-list">
              {upcoming.map((e) => (
                <li key={e.id}>
                  <div>
                    {e.name}
                    <br />
                    <small className="ap-muted">
                      {shortDate(e.date)} · {e.registered} registered
                    </small>
                  </div>
                  <b>
                    {!e.forecast
                      ? "no history yet"
                      : e.registered
                        ? `about ${e.forecast.expected} (${e.forecast.rate}%)`
                        : `usually ${e.forecast.rate}%`}
                  </b>
                </li>
              ))}
            </ul>
          )}
        </section>
        <section className="ap-panel ap-span-6">
          <h2>Plan an event</h2>
          <label className="ap-extra">
            Category
            <select value={category} onChange={(e) => setCategory(e.target.value)}>
              <option value="">{CATEGORY_NONE}</option>
              {categories.map((c) => (
                <option key={c}>{c}</option>
              ))}
            </select>
          </label>
          <label className="ap-extra">
            People you expect to register
            <input type="number" min={0} max={100000} value={people} onChange={(e) => setPeople(e.target.value)} />
          </label>
          {plan ? (
            <p>
              <span className="ap-big">{plan.expected}</span>{" "}
              <span className="ap-muted">
                likely to attend ({plan.rate}%), based on {plan.similar} similar of {plan.past} past event
                {plan.past > 1 ? "s" : ""}. This is an estimate.
              </span>
            </p>
          ) : (
            <p className="ap-empty">A forecast needs at least one finished event.</p>
          )}
        </section>
      </div>

      <section className="ap-panel">
        <h2>Attendance by section (%)</h2>
        {sections.length ? (
          <BarChart unit="%" data={sections.slice(0, 8).map((s) => ({ label: s.section, value: s.rate }))} />
        ) : (
          <p className="ap-empty">No data yet.</p>
        )}
      </section>

      <section className="ap-panel">
        <h2>Keeps missing events</h2>
        <p className="ap-muted">
          Missed the last two in a row, or missed three or more and attended under half. Approved excuses do not count.
        </p>
        {!risk.length ? (
          <p className="ap-empty">Nobody is on this list.</p>
        ) : (
          <ul className="ap-list">
            {risk.slice(0, 50).map((p) => (
              <li key={p.key}>
                <div>
                  {p.name}
                  <br />
                  <small className="ap-muted">
                    {p.section || "No section"} · missed {p.missed} of {p.events}
                    {p.inARow > 1 ? ` · ${p.inARow} in a row` : ""}
                  </small>
                </div>
                <b>{p.rate}%</b>
              </li>
            ))}
          </ul>
        )}
        <ExportButton
          label="Export list"
          disabled={!risk.length}
          report={() => ({
            title: "Members who need follow-up",
            description: "Repeated absences, not counting approved excuses",
            columns: [
              { key: "name", label: "Name", width: 28 },
              { key: "section", label: "Section", width: 16 },
              { key: "events", label: "Events", align: "right" },
              { key: "missed", label: "Missed", align: "right" },
              { key: "inARow", label: "In a row", align: "right" },
              { key: "rate", label: "Rate", align: "right" },
            ],
            rows: risk.map((p) => ({
              name: p.name,
              section: p.section,
              events: p.events,
              missed: p.missed,
              inARow: p.inARow,
              rate: `${p.rate}%`,
            })),
          })}
        />
      </section>
    </>
  );
}
