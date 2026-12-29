import Papa from "papaparse";
import type { Org } from "@/features/org/data";
import { allMeta, fileName, orgLine, safeCell, save } from "./shared";
import type { Report } from "./types";

/** CSV cannot hold a logo, so it carries the same header and footer as text lines. */
export function toCsv(report: Report, org: Org) {
  const lines: (string | number)[][] = [
    [org.name],
    [org.description],
    [orgLine(org)],
    [],
    [report.title],
    [report.description],
    ...allMeta(report),
    [],
    report.columns.map((c) => c.label),
    ...report.rows.map((r) => report.columns.map((c) => r[c.key] ?? "")),
    [],
    [org.footer_note],
    ["Prepared by", org.prepared_by],
    ["Noted by", org.noted_by],
  ];
  const csv = Papa.unparse(lines.map((line) => line.map(safeCell)));
  save(new Blob(["\uFEFF", csv], { type: "text/csv;charset=utf-8" }), fileName(report, "csv"));
}
