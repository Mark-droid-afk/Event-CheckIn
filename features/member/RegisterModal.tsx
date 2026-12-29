"use client";
import { useState } from "react";
import { db } from "@/lib/supabase";
import { RULES, check, clean } from "@/lib/validation";
import { shortDate } from "@/lib/format";
import Modal from "@/features/ui/Modal";
import Field from "@/features/ui/Field";
import { memberError, type MemberEvent } from "./data";

type Props = { event: MemberEvent; onClose: () => void; onDone: (message: string) => void };

export default function RegisterModal({ event, onClose, onDone }: Props) {
  const [section, setSection] = useState("");
  const [extra, setExtra] = useState<Record<string, string>>({});
  const [consent, setConsent] = useState(false);
  const [error, setError] = useState("");
  const [busy, setBusy] = useState(false);
  const full = event.capacity !== null && event.taken >= event.capacity;

  const submit = async (e: React.FormEvent) => {
    e.preventDefault();
    const problem = check(section, RULES.section) || (consent ? "" : "Tick the consent box first.");
    if (problem) return setError(problem);
    setBusy(true);
    const r = await db.rpc("member_register", {
      p_event: event.id,
      p_section: section.trim(),
      p_consent: consent,
      p_extra: extra,
    });
    setBusy(false);
    if (r.error) return setError(memberError(r.error.message));
    onDone(
      r.data === "waitlisted"
        ? `${event.name} is full, so you are on the waiting list.`
        : `You are registered for ${event.name}. Your ticket is under My tickets.`,
    );
  };

  return (
    <Modal title={full ? "Join the waiting list" : "Register"} onClose={onClose}>
      <form onSubmit={submit} noValidate>
        <p>
          <b>{event.name}</b>
          <br />
          {shortDate(event.date)}
          {event.venue_name && ` · ${event.venue_name}`}
        </p>
        <Field label="Section" value={section} onChange={setSection} rule={RULES.section} placeholder="BSIT 2A" />
        {event.custom_fields.map((f) => (
          <label className="ap-extra" key={f.label}>
            {f.label}
            {f.options.length ? (
              <select value={extra[f.label] ?? ""} onChange={(e) => setExtra({ ...extra, [f.label]: e.target.value })}>
                <option value="">Choose one</option>
                {f.options.map((o) => (
                  <option key={o}>{o}</option>
                ))}
              </select>
            ) : (
              <input
                value={extra[f.label] ?? ""}
                maxLength={RULES.extra.max}
                onChange={(e) => setExtra({ ...extra, [f.label]: clean(e.target.value, RULES.extra) })}
              />
            )}
          </label>
        ))}
        <label className="ap-check">
          <input type="checkbox" checked={consent} onChange={(e) => setConsent(e.target.checked)} /> I agree that my
          name and attendance are recorded for this event.
        </label>
        {error && (
          <p className="err" role="alert">
            {error}
          </p>
        )}
        <div className="ap-modal-actions">
          <button type="button" className="btn btn-line" onClick={onClose}>
            Cancel
          </button>
          <button className="btn dark" disabled={busy}>
            {busy ? "Saving…" : full ? "Join waiting list" : "Register"}
          </button>
        </div>
      </form>
    </Modal>
  );
}
