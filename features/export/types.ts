export type Column = { key: string; label: string; width?: number; align?: "left" | "right" };
export type Row = Record<string, string | number>;

/** One report. Excel, PDF and CSV are all made from this, so they always match. */
export type Report = {
  title: string;
  description: string;
  meta?: [string, string | number][];
  columns: Column[];
  rows: Row[];
};
