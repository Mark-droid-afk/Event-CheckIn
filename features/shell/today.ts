export const longToday = () =>
  new Date().toLocaleDateString(undefined, { weekday: "long", month: "long", day: "numeric" });
