import type { EventRow } from "@/lib/supabase";

export type CustomField = { label: string; options: string[] };
export type EventDetail = EventRow & { capacity: number | null; archived: boolean; custom_fields: CustomField[] };
export type Session = { id: string; name: string; late_after: string | null };

const RESERVED = ["name", "section"];

/** One field per line: "Year level" or "Shirt size: S, M, L". */
export function parseFields(text: string): CustomField[] {
  const seen = new Set<string>(RESERVED);
  const fields: CustomField[] = [];
  for (const line of text.split("\n")) {
    const [head, ...rest] = line.split(":");
    const label = head.trim().slice(0, 30);
    if (!label || seen.has(label.toLowerCase())) continue;
    seen.add(label.toLowerCase());
    const options = rest.join(":").split(",").map(o => o.trim().slice(0, 30)).filter(Boolean);
    fields.push({ label, options });
  }
  return fields.slice(0, 8);
}

export const formatFields = (fields: CustomField[]) =>
  fields.map(f => (f.options.length ? `${f.label}: ${f.options.join(", ")}` : f.label)).join("\n");