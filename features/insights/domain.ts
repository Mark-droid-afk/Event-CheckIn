/** Plain calculations on attendance records. No network and no AI, so the server and the page share them. */
export type InsightEvent = { id: string; name: string; date: string; end_date: string | null; category: string | null };
export type InsightSeat = {
  event_id: string;
  name: string;
  section: string;
  checked_in_at: string | null;
  member_id: string | null;
};
export type InsightExcuse = { event_id: string; member_id: string };
export type Records = { events: InsightEvent[]; seats: InsightSeat[]; excused: InsightExcuse[] };

type EventRate = InsightEvent & { total: number; present: number; rate: number };
type SectionTrend = { section: string; rate: number; recent: number | null; earlier: number | null };
type AtRisk = {
  key: string;
  name: string;
  section: string;
  events: number;
  missed: number;
  inARow: number;
  rate: number;
};
type Forecast = { rate: number; expected: number; similar: number; past: number };

const RECENT = 3;
const percent = (part: number, whole: number) => (whole ? Math.round((part / whole) * 100) : 0);
const average = (list: EventRate[]) =>
  list.length ? Math.round(list.reduce((s, e) => s + e.rate, 0) / list.length) : null;
const isOver = (e: InsightEvent, today: string) => (e.end_date ?? e.date) < today;

/** Finished events that had people registered, oldest first. */
export function eventRates({ events, seats }: Records, today: string): EventRate[] {
  const counts = new Map<string, { total: number; present: number }>();
  for (const s of seats) {
    const c = counts.get(s.event_id) ?? { total: 0, present: 0 };
    c.total++;
    if (s.checked_in_at) c.present++;
    counts.set(s.event_id, c);
  }
  return events
    .filter((e) => isOver(e, today) && counts.has(e.id))
    .sort((a, b) => a.date.localeCompare(b.date))
    .map((e) => {
      const c = counts.get(e.id)!;
      return { ...e, ...c, rate: percent(c.present, c.total) };
    });
}

export function trend(rates: EventRate[]) {
  return { recent: average(rates.slice(-RECENT)), earlier: average(rates.slice(-RECENT * 2, -RECENT)) };
}

export function sectionTrends(records: Records, today: string): SectionTrend[] {
  const rates = eventRates(records, today);
  const recent = new Set(rates.slice(-RECENT).map((e) => e.id));
  const earlier = new Set(rates.slice(-RECENT * 2, -RECENT).map((e) => e.id));
  const finished = new Set(rates.map((e) => e.id));
  const sections = new Map<string, InsightSeat[]>();
  for (const s of records.seats) {
    if (!s.section || !finished.has(s.event_id)) continue;
    sections.set(s.section, [...(sections.get(s.section) ?? []), s]);
  }
  const rateIn = (list: InsightSeat[]) =>
    list.length ? percent(list.filter((s) => s.checked_in_at).length, list.length) : null;
  return [...sections]
    .map(([section, list]) => ({
      section,
      rate: rateIn(list)!,
      recent: rateIn(list.filter((s) => recent.has(s.event_id))),
      earlier: rateIn(list.filter((s) => earlier.has(s.event_id))),
    }))
    .sort((a, b) => a.rate - b.rate);
}

/** People who keep missing events. Excused absences do not count. */
export function atRisk(records: Records, today: string): AtRisk[] {
  const order = new Map(eventRates(records, today).map((e, i) => [e.id, i]));
  const excused = new Set(records.excused.map((x) => `${x.event_id}|${x.member_id}`));
  const people = new Map<string, { name: string; section: string; history: { at: number; came: boolean }[] }>();
  for (const s of records.seats) {
    const at = order.get(s.event_id);
    if (at === undefined) continue;
    if (!s.checked_in_at && s.member_id && excused.has(`${s.event_id}|${s.member_id}`)) continue;
    const key = `${s.name.trim().toLowerCase()}|${s.section.trim().toLowerCase()}`;
    const p = people.get(key) ?? { name: s.name, section: s.section, history: [] };
    p.history.push({ at, came: !!s.checked_in_at });
    people.set(key, p);
  }
  return [...people]
    .map(([key, p]) => {
      const history = p.history.sort((a, b) => a.at - b.at);
      const missed = history.filter((h) => !h.came).length;
      let inARow = 0;
      while (inARow < history.length && !history[history.length - 1 - inARow].came) inARow++;
      return {
        key,
        name: p.name,
        section: p.section,
        events: history.length,
        missed,
        inARow,
        rate: percent(history.length - missed, history.length),
      };
    })
    .filter((p) => p.inARow >= 2 || (p.missed >= 3 && p.rate < 50))
    .sort((a, b) => b.inARow - a.inARow || b.missed - a.missed || a.name.localeCompare(b.name));
}

/**
 * Expected turnout: events of the same category, steadied by the overall average
 * (counted as two extra events) so one unusual day does not decide the answer.
 */
export function forecast(rates: EventRate[], category: string, registered: number): Forecast | null {
  if (!rates.length) return null;
  const overall = rates.reduce((s, e) => s + e.rate, 0) / rates.length;
  const same = rates.filter((e) => category && e.category === category);
  const rate = Math.round((same.reduce((s, e) => s + e.rate, 0) + overall * 2) / (same.length + 2));
  return { rate, expected: Math.round((registered * rate) / 100), similar: same.length, past: rates.length };
}

export function upcomingForecasts(records: Records, today: string) {
  const rates = eventRates(records, today);
  return records.events
    .filter((e) => !isOver(e, today))
    .sort((a, b) => a.date.localeCompare(b.date))
    .slice(0, 8)
    .map((e) => {
      const registered = records.seats.filter((s) => s.event_id === e.id).length;
      return {
        id: e.id,
        name: e.name,
        date: e.date,
        registered,
        forecast: forecast(rates, e.category ?? "", registered),
      };
    });
}

/** Short sentences about what stands out. */
export function findings(records: Records, today: string): string[] {
  const rates = eventRates(records, today);
  if (!rates.length)
    return ["There are no finished events with registrations yet. Findings appear after your first one."];
  const out: string[] = [];
  const { recent, earlier } = trend(rates);
  if (recent !== null && earlier !== null) {
    const change = recent - earlier;
    out.push(
      Math.abs(change) < 5
        ? `Attendance is steady: ${recent}% over the last ${RECENT} events.`
        : `Attendance is ${change > 0 ? "up" : "down"} ${Math.abs(change)} points: ${recent}% over the last ${RECENT} events, ${earlier}% before.`,
    );
  } else
    out.push(`Average attendance is ${average(rates)}% across ${rates.length} event${rates.length > 1 ? "s" : ""}.`);
  const sorted = [...rates].sort((a, b) => a.rate - b.rate);
  if (rates.length > 1 && sorted[0].rate !== sorted.at(-1)!.rate)
    out.push(
      `Best turnout: ${sorted.at(-1)!.name} (${sorted.at(-1)!.rate}%). Lowest: ${sorted[0].name} (${sorted[0].rate}%).`,
    );
  for (const s of sectionTrends(records, today)) {
    if (s.recent !== null && s.earlier !== null && s.earlier - s.recent >= 10)
      out.push(`${s.section} dropped from ${s.earlier}% to ${s.recent}%.`);
  }
  const risk = atRisk(records, today).length;
  out.push(
    risk
      ? `${risk} ${risk > 1 ? "people keep" : "person keeps"} missing events. See the list below.`
      : "Nobody is repeatedly missing events.",
  );
  return out;
}
