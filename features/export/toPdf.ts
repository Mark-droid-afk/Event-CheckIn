import type { Org } from "@/features/org/data";
import { allMeta, orgLine } from "./shared";
import type { Report } from "./types";

const esc = (v: unknown) => String(v ?? "").replace(/[&<>"']/g, (c) => `&#${c.charCodeAt(0)};`);

function reportHtml(report: Report, org: Org, origin: string) {
  const align = (i: number) => (report.columns[i].align === "right" ? ' class="r"' : "");
  return `<!doctype html><html><head><meta charset="utf-8"><title>${esc(report.title)}</title><style>
@page{size:A4 ${report.columns.length > 5 ? "landscape" : "portrait"};margin:14mm 14mm 18mm;@bottom-right{content:"Page " counter(page) " of " counter(pages);font:8pt Arial}}
*{box-sizing:border-box;margin:0;padding:0}
body{font:10pt/1.45 Arial,Helvetica,sans-serif;color:#1f1f1f;background:#fff}
header{text-align:center;padding-bottom:10px;border-bottom:2px solid #1f1f1f}
header img{width:56px;height:56px}
header h1{font-size:15pt;margin-top:4px}
header p{color:#666;font-size:9pt}
h2{margin-top:16px;font-size:12.5pt;text-align:center}
.sub{color:#666;text-align:center}
dl{display:grid;grid-template-columns:max-content 1fr;gap:2px 16px;margin:14px 0 10px;font-size:9.5pt}
dt{font-weight:700}
table{width:100%;border-collapse:collapse;font-size:9.5pt}
th,td{border:1px solid #bfbfbf;padding:5px 7px;text-align:left;vertical-align:top;overflow-wrap:anywhere}
th{background:#f2f2f2;-webkit-print-color-adjust:exact;print-color-adjust:exact}
thead{display:table-header-group}tr{break-inside:avoid}
.r{text-align:right}
footer{margin-top:18px;break-inside:avoid}
.note{color:#666;font-size:8.5pt;font-style:italic;text-align:center}
.sign{display:flex;justify-content:space-between;gap:40px;margin-top:40px}
.sign div{width:220px}
.sign b{display:block;min-height:16px;border-bottom:1px solid #1f1f1f}
.sign span{font-size:8.5pt;color:#666}
</style></head><body>
<header><img src="${esc(origin)}/logo.png" alt=""><h1>${esc(org.name)}</h1><p>${esc(org.description)}</p><p>${esc(orgLine(org))}</p></header>
<h2>${esc(report.title)}</h2><p class="sub">${esc(report.description)}</p>
<dl>${allMeta(report)
    .map(([k, v]) => `<dt>${esc(k)}</dt><dd>${esc(v)}</dd>`)
    .join("")}</dl>
<table><thead><tr>${report.columns.map((c, i) => `<th${align(i)}>${esc(c.label)}</th>`).join("")}</tr></thead>
<tbody>${report.rows.map((r) => `<tr>${report.columns.map((c, i) => `<td${align(i)}>${esc(r[c.key])}</td>`).join("")}</tr>`).join("") || `<tr><td colspan="${report.columns.length}">No records.</td></tr>`}</tbody></table>
<footer><p class="note">${esc(org.footer_note)}</p>
<div class="sign"><div><b>${esc(org.prepared_by)}</b><span>Prepared by</span></div><div><b>${esc(org.noted_by)}</b><span>Noted by</span></div></div></footer>
</body></html>`;
}

/** Opens the print window of the browser, where "Save as PDF" is one of the printers. */
export function toPdf(report: Report, org: Org) {
  const frame = document.createElement("iframe");
  frame.setAttribute("aria-hidden", "true");
  frame.style.cssText = "position:fixed;width:0;height:0;border:0;opacity:0";
  frame.onload = () => {
    const win = frame.contentWindow!;
    win.addEventListener("afterprint", () => frame.remove());
    win.focus();
    win.print();
  };
  frame.srcdoc = reportHtml(report, org, window.location.origin);
  document.body.appendChild(frame);
}
