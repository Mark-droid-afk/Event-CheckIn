/** "14:30:00" becomes "2:30 PM". Empty stays empty. */
const clock = (t: string | null | undefined) => {
  if (!t) return "";
  const [h, m] = t.split(":").map(Number);
  return `${h % 12 || 12}:${String(m).padStart(2, "0")} ${h < 12 ? "AM" : "PM"}`;
};
export const timeRange = (start: string | null | undefined, end: string | null | undefined) =>
  [clock(start), clock(end)].filter(Boolean).join(" to ");
export const shortDate = (iso: string) =>
  new Date(`${iso.slice(0, 10)}T00:00:00`).toLocaleDateString(undefined, {
    month: "short",
    day: "numeric",
    year: "numeric",
  });
