import type { Attendee } from "@/lib/supabase";
import type { Point } from "@/features/dashboard/charts";

const WALK_IN = "Walk-in";
const pad = (n: number) => String(n).padStart(2, "0");

export function summarize(list: Attendee[]) {
  const present = list.filter((a) => a.checked_in_at).length;
  return {
    total: list.length,
    present,
    absent: list.length - present,
    walkIns: list.filter((a) => a.section === WALK_IN).length,
  };
}

/** Check-ins grouped into 30 minute slots, with empty slots filled in so the chart has no gaps. */
export function arrivalsByHalfHour(list: Attendee[]): Point[] {
  const counts = new Map<number, number>();
  for (const a of list) {
    if (!a.checked_in_at) continue;
    const d = new Date(a.checked_in_at);
    const slot = d.getHours() * 60 + Math.floor(d.getMinutes() / 30) * 30;
    counts.set(slot, (counts.get(slot) ?? 0) + 1);
  }
  if (!counts.size) return [];
  const slots = [...counts.keys()];
  const first = Math.min(...slots),
    last = Math.max(...slots);
  const out: Point[] = [];
  for (let s = first; s <= last; s += 30)
    out.push({ label: `${pad(Math.floor(s / 60))}:${pad(s % 60)}`, value: counts.get(s) ?? 0 });
  return out;
}

export function presentBySection(list: Attendee[], limit = 8): Point[] {
  const counts = new Map<string, number>();
  for (const a of list) {
    if (!a.checked_in_at) continue;
    const key = a.section || "No section";
    counts.set(key, (counts.get(key) ?? 0) + 1);
  }
  return [...counts.entries()]
    .sort((a, b) => b[1] - a[1])
    .slice(0, limit)
    .map(([label, value]) => ({ label, value }));
}
