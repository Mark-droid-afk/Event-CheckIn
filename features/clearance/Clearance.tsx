"use client";
import { useState } from "react";
import { db } from "@/lib/supabase";
import { fetchAll } from "@/lib/fetchAll";
import { RULES, clean } from "@/lib/validation";
import { shortDate } from "@/lib/format";
import PageHead from "@/features/shell/PageHead";
import { ListSkeleton } from "@/features/shell/Skeleton";
import Stat from "@/features/dashboard/Stat";
import { useQuery } from "@/features/live/useQuery";
import ExportButton from "@/features/export/ExportButton";
import Modal from "@/features/ui/Modal";
import { todayISO } from "@/features/events/status";
import { standings, type ClearEvent, type Excused, type Payment, type Seat, type Standing } from "./domain";

const money = (n: number) => n.toLocaleString(undefined, { minimumFractionDigits: 2, maximumFractionDigits: 2 });
const semesterStart = () => {
  const d = new Date();
  return `${d.getFullYear()}-${d.getMonth() < 6 ? "01" : "07"}-01`;
};

function PayModal({ person, onClose }: { person: Standing; onClose: (saved: boolean) => void }) {
  const [amount, setAmount] = useState(String(person.balance));
  const [note, setNote] = useState("");
  const [error, setError] = useState("");
  const submit = async (e: React.FormEvent) => {
    e.preventDefault();
    const value = Number(amount);
    if (!(value > 0 && value <= person.balance)) return setError(`Enter an amount up to ${money(person.balance)}.`);
    const r = await db
      .from("payments")
      .insert({ person: person.name, section: person.section, amount: value, note: note.trim() });
    if (r.error) return setError("Could not record the payment.");
    onClose(true);
  };
  return (
    <Modal title="Record payment" onClose={() => onClose(false)}>
      <form onSubmit={submit} noValidate>
        <p>
          <b>{person.name}</b> owes {money(person.balance)}.
        </p>
        <label className="ap-extra">
          Amount paid
          <input type="number" min={1} step="0.01" value={amount} onChange={(e) => setAmount(e.target.value)} />
        </label>
        <label className="ap-extra">
          Note (receipt number, optional)
          <input
            value={note}
            maxLength={100}
            onChange={(e) => setNote(clean(e.target.value, { ...RULES.text, max: 100 }))}
          />
        </label>
        {error && (
          <p className="err" role="alert">
            {error}
          </p>
        )}
        <div className="ap-modal-actions">
          <button type="button" className="btn btn-line" onClick={() => onClose(false)}>
            Cancel
          </button>
          <button className="btn dark">Record</button>
        </div>
      </form>
    </Modal>
  );
}

export default function Clearance() {
  const [from, setFrom] = useState(semesterStart);
  const [to, setTo] = useState(todayISO);
  const [section, setSection] = useState("");
  const [q, setQ] = useState("");
  const [paying, setPaying] = useState<Standing | null>(null);
  const { data, error, reload } = useQuery(
    async () => {
      const [events, seats, excused, payments] = await Promise.all([
        fetchAll<ClearEvent>((a, b) => db.from("events").select("id,name,date,end_date,fine").order("id").range(a, b)),
        fetchAll<Seat>((a, b) =>
          db
            .from("attendees")
            .select("event_id,name,section,checked_in_at,member_id")
            .eq("status", "registered")
            .order("id")
            .range(a, b),
        ),
        fetchAll<Excused>((a, b) =>
          db.from("excuses").select("event_id,member_id").eq("status", "approved").order("id").range(a, b),
        ),
        fetchAll<Payment>((a, b) => db.from("payments").select("person,section,amount").order("id").range(a, b)),
      ]);
      return { events, seats, excused, payments };
    },
    ["events", "attendees", "excuses", "payments"],
    "clearance",
  );

  if (!data)
    return error ? (
      <p className="ap-empty">Could not load clearance. Run the 005 database script.</p>
    ) : (
      <ListSkeleton />
    );
  // only events that are over count against anyone
  const period = data.events.filter((e) => e.date >= from && e.date <= to && (e.end_date ?? e.date) < todayISO());
  const all = standings(period, data.seats, data.excused, data.payments);
  const sections = [...new Set(all.map((p) => p.section).filter(Boolean))];
  const shown = all.filter(
    (p) => (!section || p.section === section) && p.name.toLowerCase().includes(q.trim().toLowerCase()),
  );
  const owed = shown.reduce((n, p) => n + p.balance, 0);

  return (
    <>
      <PageHead title="Clearance">
        <ExportButton
          className="btn btn-line"
          disabled={!shown.length}
          report={() => ({
            title: "Clearance report",
            description: "Attendance and fines of each participant for the period",
            meta: [
              ["Period", `${shortDate(from)} to ${shortDate(to)}`],
              ["Events counted", period.length],
              ["Section", section || "All"],
              ["Total balance", money(owed)],
            ],
            columns: [
              { key: "name", label: "Name", width: 28 },
              { key: "section", label: "Section", width: 16 },
              { key: "events", label: "Events", width: 10, align: "right" },
              { key: "attended", label: "Attended", width: 10, align: "right" },
              { key: "excused", label: "Excused", width: 10, align: "right" },
              { key: "missed", label: "Missed", width: 10, align: "right" },
              { key: "balance", label: "Balance", width: 12, align: "right" },
              { key: "status", label: "Status", width: 14 },
            ],
            rows: shown.map((p) => ({
              name: p.name,
              section: p.section,
              events: p.events,
              attended: p.attended,
              excused: p.excused,
              missed: p.missed,
              balance: money(p.balance),
              status: p.balance ? "With balance" : "Cleared",
            })),
          })}
        />
      </PageHead>
      <div className="ap-stats">
        <Stat value={period.length} label="Events counted" accent="var(--cyan)" />
        <Stat value={shown.length} label="People" />
        <Stat value={shown.filter((p) => !p.balance).length} label="Cleared" accent="#ffe08a" />
        <Stat value={money(owed)} label="Unpaid fines" accent="var(--coral)" />
      </div>
      <section className="ap-panel">
        <div className="ap-toolbar">
          <input type="date" aria-label="From" value={from} onChange={(e) => setFrom(e.target.value)} />
          <input type="date" aria-label="To" value={to} onChange={(e) => setTo(e.target.value)} />
          <select aria-label="Section" value={section} onChange={(e) => setSection(e.target.value)}>
            <option value="">All sections</option>
            {sections.map((s) => (
              <option key={s}>{s}</option>
            ))}
          </select>
          <input
            type="search"
            aria-label="Search name"
            placeholder="Search name"
            value={q}
            maxLength={RULES.search.max}
            onChange={(e) => setQ(clean(e.target.value, RULES.search))}
          />
        </div>
        {!shown.length ? (
          <p className="ap-empty">No finished events with participants in this period.</p>
        ) : (
          <div className="ap-tablewrap">
            <table className="ap-table">
              <thead>
                <tr>
                  {["Name", "Section", "Events", "Attended", "Excused", "Missed", "Balance", ""].map((h, i) => (
                    <th key={i}>{h}</th>
                  ))}
                </tr>
              </thead>
              <tbody>
                {shown.map((p) => (
                  <tr key={p.key}>
                    <td>
                      <b>{p.name}</b>
                    </td>
                    <td>{p.section}</td>
                    <td>{p.events}</td>
                    <td>{p.attended}</td>
                    <td>{p.excused}</td>
                    <td>{p.missed}</td>
                    <td>{money(p.balance)}</td>
                    <td>
                      {p.balance ? (
                        <button className="sm btn-line" onClick={() => setPaying(p)}>
                          Pay
                        </button>
                      ) : (
                        <span className="ap-chip on">Cleared</span>
                      )}
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        )}
      </section>
      {paying && (
        <PayModal
          person={paying}
          onClose={(saved) => {
            setPaying(null);
            if (saved) reload();
          }}
        />
      )}
    </>
  );
}
