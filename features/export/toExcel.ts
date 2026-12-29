import type { Borders, Cell, Row } from "exceljs";
import type { Org } from "@/features/org/data";
import { allMeta, fileName, orgLine, safeCell, save } from "./shared";
import type { Report } from "./types";

const INK = "FF1F1F1F",
  GREY = "FF666666",
  LINE = "FFBFBFBF",
  SHADE = "FFF2F2F2";

export async function toExcel(report: Report, org: Org) {
  const lib = await import("exceljs"); // loaded only when someone exports
  const book = new (lib.default ?? lib).Workbook();
  const count = Math.max(report.columns.length, 4);
  const sheet = book.addWorksheet("Report", {
    views: [{ showGridLines: false }],
    pageSetup: {
      paperSize: 9,
      orientation: count > 5 ? "landscape" : "portrait",
      fitToPage: true,
      fitToWidth: 1,
      fitToHeight: 0,
      margins: { left: 0.5, right: 0.5, top: 0.6, bottom: 0.7, header: 0.3, footer: 0.3 },
    },
    headerFooter: { oddFooter: `&L&8${org.name.replace(/&/g, "&&")}&R&8Page &P of &N` },
  });
  sheet.columns = Array.from({ length: count }, (_, i) => ({ width: report.columns[i]?.width ?? 18 }));

  const line = (text: string, font: object, height?: number) => {
    const row = sheet.addRow([]);
    sheet.mergeCells(row.number, 1, row.number, count);
    Object.assign(row.getCell(1), {
      value: safeCell(text),
      font: { color: { argb: INK }, ...font },
      alignment: { horizontal: "center", vertical: "middle", wrapText: true },
    });
    if (height) row.height = height;
    return row;
  };

  // header: logo, organization, report title
  const logoRow = sheet.addRow([]);
  logoRow.height = 52;
  try {
    const bytes = await (await fetch("/logo.png")).arrayBuffer();
    const id = book.addImage({ buffer: bytes, extension: "png" });
    // Placed in pixels and EMUs (9525 per pixel): exceljs gets fractional column anchors wrong.
    const pixels: number[] = sheet.columns.map((c) => (c.width ?? 18) * 7 + 5);
    let left = (pixels.reduce((a, b) => a + b, 0) - 62) / 2,
      col = 0;
    while (col < pixels.length - 1 && left >= pixels[col]) left -= pixels[col++];
    sheet.addImage(id, {
      // native anchors work but are missing from the type definitions
      tl: {
        nativeCol: col,
        nativeColOff: Math.round(Math.max(0, left) * 9525),
        nativeRow: 0,
        nativeRowOff: 38100,
      } as unknown as { col: number; row: number },
      ext: { width: 62, height: 62 },
    });
  } catch {
    /* the report is still complete without the picture */
  }
  line(org.name, { size: 16, bold: true }, 24);
  if (org.description) line(org.description, { size: 10, color: { argb: GREY } });
  if (orgLine(org)) line(orgLine(org), { size: 9, color: { argb: GREY } });
  sheet.lastRow!.eachCell({ includeEmpty: true }, (c: Cell) => {
    c.border = { bottom: { style: "medium", color: { argb: INK } } };
  });
  sheet.addRow([]);
  line(report.title, { size: 13, bold: true }, 20);
  line(report.description, { size: 10, color: { argb: GREY } });
  sheet.addRow([]);
  for (const [label, value] of allMeta(report)) {
    const row = sheet.addRow([label, safeCell(value)]);
    row.getCell(1).font = { bold: true, size: 10 };
    row.getCell(2).font = { size: 10 };
  }
  sheet.addRow([]);

  // the table
  const thin = { style: "thin" as const, color: { argb: LINE } };
  const border: Partial<Borders> = { top: thin, bottom: thin, left: thin, right: thin };
  const head = sheet.addRow(report.columns.map((c) => c.label));
  head.eachCell((c: Cell, i: number) =>
    Object.assign(c, {
      font: { bold: true, size: 10 },
      border,
      fill: { type: "pattern", pattern: "solid", fgColor: { argb: SHADE } },
      alignment: { horizontal: report.columns[i - 1].align ?? "left" },
    }),
  );
  sheet.pageSetup.printTitlesRow = `${head.number}:${head.number}`;
  for (const data of report.rows) {
    const row = sheet.addRow(report.columns.map((c) => safeCell(data[c.key] ?? "")));
    report.columns.forEach((c, i) =>
      Object.assign(row.getCell(i + 1), {
        font: { size: 10 },
        border,
        alignment: { horizontal: c.align ?? "left", vertical: "top", wrapText: true },
      }),
    );
  }
  if (!report.rows.length) line("No records.", { size: 10, color: { argb: GREY } });

  // footer: note and signature lines
  sheet.addRow([]);
  line(org.footer_note, { size: 9, italic: true, color: { argb: GREY } });
  sheet.addRow([]);
  sheet.addRow([]);
  const right = Math.max(3, count - 1);
  const names = sheet.addRow([]);
  names.getCell(1).value = safeCell(org.prepared_by);
  names.getCell(right).value = safeCell(org.noted_by);
  const labels = sheet.addRow([]);
  labels.getCell(1).value = "Prepared by";
  labels.getCell(right).value = "Noted by";
  for (const i of [1, right]) {
    names.getCell(i).font = { bold: true, size: 10 };
    labels.getCell(i).font = { size: 9, color: { argb: GREY } };
    labels.getCell(i).border = { top: { style: "thin", color: { argb: INK } } };
  }

  // one typeface, the same as the PDF
  sheet.eachRow((row: Row) =>
    row.eachCell({ includeEmpty: true }, (c: Cell) => {
      c.font = { ...c.font, name: "Arial" };
    }),
  );

  save(
    new Blob([await book.xlsx.writeBuffer()], {
      type: "application/vnd.openxmlformats-officedocument.spreadsheetml.sheet",
    }),
    fileName(report, "xlsx"),
  );
}
