import type { Org } from "@/features/org/data";
import type { Report } from "./types";

const generatedOn = () => new Date().toLocaleString(undefined, { dateStyle: "long", timeStyle: "short" });
export const fileName = (r: Report, ext: string) =>
  `${r.title.replace(/[^\p{L}\p{N} .-]/gu, "").trim() || "report"}.${ext}`;
export const orgLine = (org: Org) => [org.address, org.contact].filter(Boolean).join("  |  ");
export const allMeta = (r: Report): [string, string][] =>
  [
    ...(r.meta ?? []),
    ["Total records", r.rows.length] as [string, number],
    ["Generated", generatedOn()] as [string, string],
  ].map(([k, v]) => [k, String(v)]);

export function save(blob: Blob, name: string) {
  const link = document.createElement("a");
  link.href = URL.createObjectURL(blob);
  link.download = name;
  link.click();
  setTimeout(() => URL.revokeObjectURL(link.href), 1000);
}

/** Stops a spreadsheet from running text that starts like a formula. */
export const safeCell = (v: string | number) => (typeof v === "string" && /^[=+\-@\t\r]/.test(v) ? `'${v}` : v);
