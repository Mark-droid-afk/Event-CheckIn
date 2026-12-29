"use client";
import { useState } from "react";
import Papa from "papaparse";
import { RULES, check, clean } from "@/lib/validation";
import { useConfirm } from "@/features/ui/ConfirmProvider";
import Field from "@/features/ui/Field";
import type { CustomField } from "@/features/events/domain/event";
import { addAttendees, scanTicket, type NewAttendee } from "@/features/attendance/data/attendanceRepository";
import { previewImport, type ImportPreview } from "./domain/importCsv";
import ImportPreviewPanel from "./ImportPreviewPanel";

type Props = {
  eventId: string;
  sessionId: string;
  fields: CustomField[];
  existing: { name: string; section: string }[];
  onDone: () => void;
};

export default function AddAttendees({ eventId, sessionId, fields, existing, onDone }: Props) {
  const confirm = useConfirm();
  const [name, setName] = useState("");
  const [extra, setExtra] = useState<Record<string, string>>({});
  const [err, setErr] = useState("");
  const [msg, setMsg] = useState("");
  const [preview, setPreview] = useState<ImportPreview | null>(null);

  const save = async (people: NewAttendee[]) => {
    const r = await addAttendees(eventId, people);
    if (r.error) {
      setMsg("Could not add them. Check the connection.");
      return null;
    }
    onDone();
    return r.added;
  };

  const walkIn = async () => {
    const problem = check(name, RULES.name);
    setErr(problem);
    if (problem) return;
    if (!(await confirm({ title: "Add walk-in?", message: `Add ${name.trim()} and check them in.`, action: "Add" })))
      return;
    const added = await save([{ name: name.trim(), section: "Walk-in", extra }]);
    if (!added) return;
    setName("");
    setExtra({});
    if (added[0].status === "waitlisted") return setMsg("The event is full. Added to the waitlist.");
    const r = await scanTicket(eventId, sessionId, added[0].token, "in");
    setMsg(r.result === "in" ? "Walk-in added and checked in." : "Added, but not checked in.");
    onDone();
  };

  const importCsv = (file: File) => {
    if (!file.name.toLowerCase().endsWith(".csv") || file.size > 500_000)
      return setMsg("Choose a .csv file under 500 KB.");
    Papa.parse<Record<string, string>>(file, {
      header: true,
      skipEmptyLines: true,
      transformHeader: (h) => h.trim().toLowerCase(),
      complete: ({ data }) => {
        if (data.length > 2000) return setMsg("Too many rows. The maximum is 2000.");
        setMsg("");
        setPreview(previewImport(data, fields, existing));
      },
    });
  };

  const confirmImport = async (people: NewAttendee[]) => {
    setPreview(null);
    const added = await save(people);
    if (!added) return;
    const waiting = added.filter((a) => a.status === "waitlisted").length;
    setMsg(`Added ${added.length}. Waitlisted ${waiting}.`);
  };

  const columns = ["name", "section", ...fields.map((f) => f.label)].join(", ");

  return (
    <section className="tile">
      <h2>Add people</h2>
      <label>
        Import CSV ({columns})
        <input
          type="file"
          accept=".csv"
          onChange={(e) => {
            const f = e.target.files?.[0];
            if (f) importCsv(f);
            e.target.value = "";
          }}
        />
      </label>
      {preview && <ImportPreviewPanel preview={preview} onConfirm={confirmImport} onCancel={() => setPreview(null)} />}
      <Field
        label="Walk-in name"
        value={name}
        onChange={setName}
        rule={RULES.name}
        error={err}
        placeholder="Juan Dela Cruz"
      />
      {fields.map((f) => (
        <label className="ap-extra" key={f.label}>
          {f.label}
          {f.options.length ? (
            <select value={extra[f.label] ?? ""} onChange={(e) => setExtra({ ...extra, [f.label]: e.target.value })}>
              <option value="">Choose…</option>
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
      <button onClick={walkIn}>Add walk-in</button>
      <p role="status">{msg}</p>
    </section>
  );
}
