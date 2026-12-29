export type Feedback = {
  id: string;
  name: string;
  role: string;
  message: string;
  rating: number;
  approved: boolean;
  created_at: string;
};
export type Sort = "new" | "latest" | "oldest";

export const SORTS: [Sort, string][] = [
  ["new", "New (waiting) first"],
  ["latest", "Latest to oldest"],
  ["oldest", "Oldest to latest"],
];

export function arrange(list: Feedback[], search: string, rating: number, sort: Sort) {
  const needle = search.trim().toLowerCase();
  const byDate = (a: Feedback, b: Feedback) => b.created_at.localeCompare(a.created_at);
  return list
    .filter(
      (f) => (!rating || f.rating === rating) && `${f.name} ${f.role} ${f.message}`.toLowerCase().includes(needle),
    )
    .sort((a, b) => {
      if (sort === "oldest") return -byDate(a, b);
      if (sort === "new" && a.approved !== b.approved) return a.approved ? 1 : -1;
      return byDate(a, b);
    });
}
