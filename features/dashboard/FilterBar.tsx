"use client";
import { NO_FILTERS, type Filters, type Range, type Show } from "./filters";
import type { OverviewEvent, OverviewPerson } from "./domain";

type Props = { value: Filters; events: OverviewEvent[]; people: OverviewPerson[]; onChange: (f: Filters) => void };

export default function FilterBar({ value: f, events, people, onChange }: Props) {
  const set = (patch: Partial<Filters>) => onChange({ ...f, ...patch });
  const categories = [...new Set(events.map((e) => e.category).filter(Boolean))] as string[];
  const sections = [...new Set(people.map((p) => p.section).filter(Boolean))].sort();
  const changed = JSON.stringify(f) !== JSON.stringify(NO_FILTERS);

  return (
    <div className="ap-toolbar ap-noprint" role="group" aria-label="Filters">
      <select aria-label="Show" value={f.show} onChange={(e) => set({ show: e.target.value as Show })}>
        <option value="all">All data</option>
        <option value="attendance">Attendance only</option>
        <option value="events">Events only</option>
        <option value="activity">Recent activity only</option>
      </select>
      <select aria-label="Date range" value={f.range} onChange={(e) => set({ range: e.target.value as Range })}>
        <option value="all">All dates</option>
        <option value="7">Last 7 days</option>
        <option value="30">Last 30 days</option>
        <option value="month">This month</option>
        <option value="year">This year</option>
        <option value="custom">Choose dates</option>
      </select>
      {f.range === "custom" && (
        <>
          <input type="date" aria-label="From date" value={f.from} onChange={(e) => set({ from: e.target.value })} />
          <input type="date" aria-label="To date" value={f.to} onChange={(e) => set({ to: e.target.value })} />
        </>
      )}
      <select aria-label="Category" value={f.category} onChange={(e) => set({ category: e.target.value, event: "" })}>
        <option value="">All categories</option>
        {categories.map((c) => (
          <option key={c}>{c}</option>
        ))}
      </select>
      <select aria-label="Event" value={f.event} onChange={(e) => set({ event: e.target.value })}>
        <option value="">All events</option>
        {events
          .filter((e) => !f.category || e.category === f.category)
          .map((e) => (
            <option key={e.id} value={e.id}>
              {e.name}
            </option>
          ))}
      </select>
      <select aria-label="Section" value={f.section} onChange={(e) => set({ section: e.target.value })}>
        <option value="">All sections</option>
        {sections.map((s) => (
          <option key={s}>{s}</option>
        ))}
      </select>
      {changed && (
        <button type="button" className="sm btn-line" onClick={() => onChange(NO_FILTERS)}>
          Clear filters
        </button>
      )}
    </div>
  );
}
