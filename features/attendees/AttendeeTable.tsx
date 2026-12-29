"use client";
import { useMemo, useState } from "react";
import Link from "next/link";
import { RULES } from "@/lib/validation";
import Field from "@/features/ui/Field";
import Icon from "@/features/ui/Icon";
import {
  promoteAttendee,
  removeAttendees,
  resetTicket,
  scanTicket,
  undoCheckIn,
} from "@/features/attendance/data/attendanceRepository";
import ExportButton from "@/features/export/ExportButton";
import { attendeeReport } from "@/features/export/attendeeReport";
import type { CustomField } from "@/features/events/domain/event";
import HistoryPanel from "@/features/history/HistoryPanel";
import BulkBar from "./BulkBar";
import { useConfirm } from "@/features/ui/ConfirmProvider";
import { shareTicket } from "./shareTicket";
import { describeScan, type AttendeeRow, type ScanMode } from "@/features/attendance/domain/attendance";

type Filter = "all" | "present" | "absent" | "late" | "left" | "waitlist";
const FILTERS: Record<Filter, [string, (a: AttendeeRow) => boolean]> = {
  all: ["Everyone", () => true],
  present: ["Present", (a) => !!a.checked_in_at],
  absent: ["Not yet", (a) => !a.checked_in_at && a.status === "registered"],
  late: ["Late", (a) => a.late],
  left: ["Left", (a) => !!a.time_out],
  waitlist: ["Waitlist", (a) => a.status === "waitlisted"],
};
const clock = (iso: string) => new Date(iso).toLocaleTimeString([], { hour: "2-digit", minute: "2-digit" });

function statusText(a: AttendeeRow) {
  if (a.status === "waitlisted") return "Waitlist";
  if (!a.checked_in_at) return "Not yet";
  const late = a.late ? " (late)" : "";
  const out = a.time_out ? `, out ${clock(a.time_out)}` : "";
  return `In ${clock(a.checked_in_at)}${late}${out}`;
}

type Props = { list: AttendeeRow[]; eventId: string; sessionId: string; fields: CustomField[]; onChanged: () => void };

export default function AttendeeTable({ list, eventId, sessionId, fields, onChanged }: Props) {
  const confirm = useConfirm();
  const [q, setQ] = useState("");
  const [filter, setFilter] = useState<Filter>("all");
  const [busy, setBusy] = useState("");
  const [msg, setMsg] = useState("");
  const [picked, setPicked] = useState<Set<string>>(new Set());
  const [open, setOpen] = useState("");

  const rows = useMemo(() => {
    const needle = q.toLowerCase();
    return list.filter((a) => FILTERS[filter][1](a) && `${a.name} ${a.section}`.toLowerCase().includes(needle));
  }, [list, q, filter]);

  const run = async (id: string, action: () => Promise<string>) => {
    setBusy(id);
    setMsg(await action());
    setBusy("");
    onChanged();
  };
  const scan = (a: AttendeeRow, mode: ScanMode) =>
    run(a.id, async () => {
      const r = await scanTicket(eventId, sessionId, a.token, mode);
      return describeScan(r.result, r.person).text;
    });
  const undo = async (a: AttendeeRow) => {
    if (
      !(await confirm({
        title: "Undo check-in?",
        message: `${a.name} will be marked as not yet arrived.`,
        action: "Undo",
        danger: true,
      }))
    )
      return;
    run(a.id, async () => ((await undoCheckIn(sessionId, a.id)) ? "Check-in removed." : "Could not undo."));
  };
  const promote = async (a: AttendeeRow) => {
    if (await confirm({ title: "Give a slot?", message: `Move ${a.name} off the waitlist.`, action: "Give slot" }))
      run(a.id, () => promoteAttendee(a.id));
  };

  const chosen = list.filter((a) => picked.has(a.id));
  const pick = (id: string) => {
    const next = new Set(picked);
    if (!next.delete(id)) next.add(id);
    setPicked(next);
  };
  const bulkCheckIn = () =>
    run("bulk", async () => {
      let done = 0;
      for (const a of chosen) if ((await scanTicket(eventId, sessionId, a.token, "in")).result === "in") done++;
      setPicked(new Set());
      return `Checked in ${done} of ${chosen.length}.`;
    });
  const bulkRemove = () =>
    run("bulk", async () => {
      const ok = await removeAttendees(chosen.map((a) => a.id));
      setPicked(new Set());
      return ok ? `Removed ${chosen.length}.` : "Could not remove everyone.";
    });
  const reset = async (a: AttendeeRow) => {
    if (
      !(await confirm({
        title: "New ticket code?",
        message: `${a.name}'s old QR code will stop working.`,
        action: "Create new code",
        danger: true,
      }))
    )
      return;
    run(a.id, async () =>
      (await resetTicket(a.id)) ? "New ticket created. Share the new link." : "Could not reset the ticket.",
    );
  };
  const share = async (a: AttendeeRow) => setMsg(await shareTicket(a.name, a.token));

  return (
    <section className="ap-panel">
      <Field label="Search" value={q} onChange={setQ} rule={RULES.search} placeholder="Name or section" />
      <div className="ap-filters">
        {(Object.keys(FILTERS) as Filter[]).map((key) => (
          <button key={key} className={`ap-tab ${filter === key ? "on" : ""}`} onClick={() => setFilter(key)}>
            {FILTERS[key][0]}
          </button>
        ))}
      </div>
      <p role="status">{msg}</p>
      <BulkBar
        count={chosen.length}
        total={rows.length}
        busy={busy === "bulk"}
        onSelectAll={() => setPicked(new Set(rows.map((a) => a.id)))}
        onClear={() => setPicked(new Set())}
        onCheckIn={bulkCheckIn}
        onRemove={bulkRemove}
        exporter={
          <ExportButton label="Export selected" report={() => attendeeReport(chosen, fields, "Selected attendees")} />
        }
      />
      {!rows.length ? (
        <p className="ap-empty">
          {list.length ? "Nobody matches." : "No attendees yet. Import a CSV on the Scan tab."}
        </p>
      ) : (
        rows.map((a) => (
          <div key={a.id}>
            <div className="ap-att">
              <div>
                <input
                  type="checkbox"
                  className="ap-pick"
                  checked={picked.has(a.id)}
                  onChange={() => pick(a.id)}
                  aria-label={`Select ${a.name}`}
                />
                <b>{a.name}</b>
                <br />
                <small>
                  {[a.section || "No section", ...Object.entries(a.extra).map(([k, v]) => `${k}: ${v}`)].join(" · ")}
                </small>
              </div>
              <span className={`ap-chip ${a.checked_in_at ? "on" : a.status === "waitlisted" ? "pending" : ""}`}>
                {statusText(a)}
              </span>
              <span className="ap-actions">
                <Link href={`/ticket/${a.token}`} target="_blank" className="ap-linkbtn">
                  Ticket
                </Link>
                <button className="sm btn-line" onClick={() => share(a)}>
                  Share
                </button>
                <button className="sm btn-line" disabled={busy === a.id} onClick={() => reset(a)}>
                  New code
                </button>
                <button className="sm btn-line" onClick={() => setOpen(open === a.id ? "" : a.id)}>
                  History
                </button>
              </span>
              <div className="ap-actions">
                {a.status === "waitlisted" ? (
                  <button className="sm" disabled={busy === a.id} onClick={() => promote(a)}>
                    Give slot
                  </button>
                ) : !a.checked_in_at ? (
                  <button className="sm" disabled={busy === a.id} onClick={() => scan(a, "in")}>
                    Check in
                  </button>
                ) : (
                  <>
                    {!a.time_out && (
                      <button className="sm" disabled={busy === a.id} onClick={() => scan(a, "out")}>
                        Time out
                      </button>
                    )}
                    <button className="sm btn-line" disabled={busy === a.id} onClick={() => undo(a)}>
                      <Icon name="undo" size={14} /> Undo
                    </button>
                  </>
                )}
              </div>
            </div>
            {open === a.id && <HistoryPanel name={a.name} section={a.section} />}
          </div>
        ))
      )}
    </section>
  );
}
