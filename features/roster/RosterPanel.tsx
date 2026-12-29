"use client";
import { useState } from "react";
import Papa from "papaparse";
import { db } from "@/lib/supabase";
import { RULES, check, clean } from "@/lib/validation";
import { unwrap, useQuery } from "@/features/live/useQuery";
import { useConfirm } from "@/features/ui/ConfirmProvider";

type Entry = { email: string; full_name: string; section: string };

/** Reads a CSV with the columns name, email, section and keeps only the valid lines. */
function parseRoster(rows: Record<string, string>[]) {
  const good = new Map<string, Entry>();
  let skipped = 0;
  for (const row of rows) {
    const full_name = (row.name ?? row.full_name ?? "").trim();
    const email = (row.email ?? "").trim().toLowerCase();
    const section = clean((row.section ?? "").trim(), RULES.section);
    if (check(full_name, RULES.name) || check(email, RULES.email)) skipped++;
    else good.set(email, { full_name, email, section });
  }
  return { entries: [...good.values()], skipped };
}

export default function RosterPanel() {
  const confirm = useConfirm();
  const { data, error, reload } = useQuery(
    () => unwrap<Entry[]>(db.from("roster").select("email,full_name,section").order("full_name").limit(5000)),
    ["roster"],
    "roster",
  );
  const [msg, setMsg] = useState("");

  const load = (input: HTMLInputElement) => {
    const file = input.files?.[0];
    if (!file) return;
    Papa.parse<Record<string, string>>(file, {
      header: true,
      skipEmptyLines: true,
      transformHeader: (h) => h.trim().toLowerCase().replace(/\s+/g, "_"),
      complete: async (result) => {
        input.value = "";
        const { entries, skipped } = parseRoster(result.data.slice(0, 5000));
        if (!entries.length) return setMsg("No valid lines. The first line must be: name,email,section");
        if (
          !(await confirm({
            title: "Import member list?",
            message: `${entries.length} people will be saved${skipped ? `, ${skipped} invalid lines skipped` : ""}.`,
            action: "Import",
          }))
        )
          return;
        const r = await db.from("roster").upsert(entries);
        setMsg(r.error ? "Could not import the list." : `${entries.length} imported.`);
        reload();
      },
    });
  };
  const empty = async () => {
    if (
      !(await confirm({
        title: "Clear the list?",
        message: "Accounts and registrations stay. Only this imported list is removed.",
        action: "Clear",
        danger: true,
      }))
    )
      return;
    await db.from("roster").delete().neq("email", "");
    reload();
  };

  return (
    <section className="ap-panel">
      <h2>Member list ({data?.length ?? 0})</h2>
      <p className="ap-muted">
        Import a CSV with the columns name, email, section. People on it are accepted as members when they sign up, and
        you can add them all to an event from its Tools tab.
      </p>
      <label className="ap-extra">
        CSV file
        <input type="file" accept=".csv,text/csv" onChange={(e) => load(e.target)} />
      </label>
      {msg && (
        <p className="ap-ok" role="status">
          {msg}
        </p>
      )}
      {error && <p className="err">Run the 005 database script to use the member list.</p>}
      {!!data?.length && (
        <>
          <ul className="ap-list ap-scroll">
            {data.map((e) => (
              <li key={e.email}>
                <div>
                  {e.full_name}
                  <br />
                  <small className="ap-muted">{e.email}</small>
                </div>
                <small>{e.section}</small>
              </li>
            ))}
          </ul>
          <button className="sm btn-line" onClick={empty}>
            Clear list
          </button>
        </>
      )}
    </section>
  );
}
