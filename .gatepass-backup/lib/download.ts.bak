import Papa from "papaparse";

export function downloadCsv(rows: object[], title: string) {
  const csv = Papa.unparse(rows, { escapeFormulae: true });
  const link = document.createElement("a");
  link.href = URL.createObjectURL(new Blob([csv], { type: "text/csv" }));
  link.download = `${title.replace(/[^\p{L}\p{N} .-]/gu, "")}.csv`;
  link.click();
  URL.revokeObjectURL(link.href);
}
