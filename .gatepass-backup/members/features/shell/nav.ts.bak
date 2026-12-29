export type BadgeKey = "feedback" | "officers";
export type NavItem = { href: string; label: string; icon: string; admin?: boolean; badge?: BadgeKey };

export const NAV_GROUPS: { title: string; items: NavItem[] }[] = [
  { title: "Workspace", items: [
    { href: "/dashboard", label: "Overview", icon: "grid" },
    { href: "/dashboard/events", label: "Events", icon: "calendar" },
    { href: "/dashboard/reports", label: "Reports", icon: "chart" },
  ] },
  { title: "Manage", items: [
    { href: "/dashboard/feedback", label: "Feedback", icon: "chat", badge: "feedback" },
    { href: "/dashboard/officers", label: "Officers", icon: "shield", admin: true, badge: "officers" },
    { href: "/dashboard/activity", label: "Activity log", icon: "list", admin: true },
  ] },
  { title: "Account", items: [
    { href: "/dashboard/settings", label: "Settings", icon: "sliders" },
  ] },
];

export const isActive = (path: string, href: string) =>
  href === "/dashboard" ? path === href : path === href || path.startsWith(`${href}/`);