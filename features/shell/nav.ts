export type BadgeKey = "feedback" | "officers" | "requests" | "excuses";
type NavItem = { href: string; label: string; icon: string; admin?: boolean; badges?: BadgeKey[] };
type SubPage = { href: string; label: string; icon: string; admin?: boolean; badge?: BadgeKey };

type NavGroup = { title: string; items: NavItem[] };
export type Area = "staff" | "member";

export const NAV_GROUPS: NavGroup[] = [
  {
    title: "Workspace",
    items: [
      { href: "/dashboard", label: "Overview", icon: "grid" },
      { href: "/dashboard/events", label: "Events", icon: "ticket" },
    ],
  },
  {
    title: "Members",
    items: [{ href: "/dashboard/members", label: "Members", icon: "users", badges: ["requests", "excuses"] }],
  },
  {
    title: "Manage",
    items: [
      { href: "/dashboard/places", label: "Places", icon: "pin" },
      { href: "/dashboard/feedback", label: "Feedback", icon: "chat", badges: ["feedback"] },
      { href: "/dashboard/officers", label: "Officers", icon: "shield", admin: true, badges: ["officers"] },
    ],
  },
  { title: "Account", items: [{ href: "/dashboard/settings", label: "Settings", icon: "sliders" }] },
];

export const MEMBER_GROUPS: NavGroup[] = [
  {
    title: "My space",
    items: [
      { href: "/member", label: "Home", icon: "home" },
      { href: "/member/events", label: "Join events", icon: "calendar" },
      { href: "/member/tickets", label: "My tickets", icon: "ticket" },
      { href: "/member/places", label: "Places", icon: "pin" },
    ],
  },
  {
    title: "My record",
    items: [
      { href: "/member/history", label: "Attendance", icon: "award" },
      { href: "/member/settings", label: "Settings", icon: "sliders" },
    ],
  },
];

/** Pages without a menu entry. Each is opened by a button on its parent page. */
export const SUB_PAGES: Record<string, SubPage[]> = {
  "/dashboard/events": [{ href: "/dashboard/calendar", label: "Calendar", icon: "calendar" }],
  "/dashboard/members": [
    { href: "/dashboard/requests", label: "Event requests", icon: "send", badge: "requests" },
    { href: "/dashboard/excuses", label: "Excuse letters", icon: "note", badge: "excuses" },
  ],
  "/dashboard/places": [{ href: "/dashboard/equipment", label: "Equipment", icon: "list" }],
  "/dashboard/officers": [{ href: "/dashboard/activity", label: "Activity log", icon: "list", admin: true }],
  "/member/events": [
    { href: "/member/requests", label: "Request an event", icon: "send" },
    { href: "/member/gallery", label: "Gallery", icon: "globe" },
  ],
  "/member/tickets": [
    { href: "/member/qr", label: "My QR ID", icon: "scan" },
    { href: "/member/checkin", label: "Check in", icon: "check" },
  ],
  "/member/history": [{ href: "/member/excuses", label: "Excuse letters", icon: "note" }],
};

/** Opened from the "See more" link on the home page. */
const FROM_HOME: Record<string, string> = {
  "/dashboard/announcements": "/dashboard",
  "/member/announcements": "/member",
};

/** The views inside the overview page. */
export const OVERVIEW_TABS = [
  { key: "overview", label: "Overview", icon: "grid" },
  { key: "reports", label: "Reports", icon: "chart" },
  { key: "clearance", label: "Clearance", icon: "check" },
  { key: "insights", label: "AI insights", icon: "spark" },
] as const;

/** The page a sub page belongs to, or "" when the path is not a sub page. */
export const parentOf = (path: string) =>
  FROM_HOME[path] ?? Object.keys(SUB_PAGES).find((p) => SUB_PAGES[p].some((s) => s.href === path)) ?? "";

export const labelOf = (href: string) =>
  [...NAV_GROUPS, ...MEMBER_GROUPS].flatMap((g) => g.items).find((i) => i.href === href)?.label ?? "Home";

export function isActive(path: string, href: string): boolean {
  if (parentOf(path) === href) return true;
  return href === "/dashboard" || href === "/member" ? path === href : path === href || path.startsWith(`${href}/`);
}
