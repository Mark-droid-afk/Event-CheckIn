export type ClearEvent = { id: string; name: string; date: string; end_date: string | null; fine: number };
export type Seat = {
  event_id: string;
  name: string;
  section: string;
  checked_in_at: string | null;
  member_id: string | null;
};
export type Excused = { event_id: string; member_id: string };
export type Payment = { person: string; section: string; amount: number };
export type Standing = {
  key: string;
  name: string;
  section: string;
  events: number;
  attended: number;
  excused: number;
  missed: number;
  fines: number;
  paid: number;
  balance: number;
};

const keyOf = (name: string, section: string) => `${name.trim().toLowerCase()}|${section.trim().toLowerCase()}`;

/** Who attended what in a period, and what they still owe. People are matched by name and section. */
export function standings(events: ClearEvent[], seats: Seat[], excused: Excused[], payments: Payment[]): Standing[] {
  const byEvent = new Map(events.map((e) => [e.id, e]));
  const ok = new Set(excused.map((x) => `${x.event_id}|${x.member_id}`));
  const people = new Map<string, Standing>();
  for (const s of seats) {
    const event = byEvent.get(s.event_id);
    if (!event) continue;
    const key = keyOf(s.name, s.section);
    const p = people.get(key) ?? {
      key,
      name: s.name,
      section: s.section,
      events: 0,
      attended: 0,
      excused: 0,
      missed: 0,
      fines: 0,
      paid: 0,
      balance: 0,
    };
    p.events++;
    if (s.checked_in_at) p.attended++;
    else if (s.member_id && ok.has(`${s.event_id}|${s.member_id}`)) p.excused++;
    else {
      p.missed++;
      p.fines += Number(event.fine);
    }
    people.set(key, p);
  }
  for (const pay of payments) {
    const p = people.get(keyOf(pay.person, pay.section));
    if (p) p.paid += Number(pay.amount);
  }
  return [...people.values()]
    .map((p) => ({ ...p, balance: Math.max(0, p.fines - p.paid) }))
    .sort((a, b) => a.section.localeCompare(b.section) || a.name.localeCompare(b.name));
}
