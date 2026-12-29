export type BadgeKey = "feedback" | "officers" | "requests" | "excuses";
type NavItem = { href: string; label: string; icon: string; admin?: boolean; badge?: BadgeKey };

type NavGroup = { title: string; items: NavItem[] };
export type Area = "staff" | "member";

export const NAV_GROUPS: NavGroup[] = [
  {
    title: "Workspace",
    items: [
      { href: "/dashboard", label: "Overview", icon: "grid" },
      { href: "/dashboard/events", label: "Events", icon: "ticket" },
      { href: "/dashboard/calendar", label: "Calendar", icon: "calendar" },
      { href: "/dashboard/reports", label: "Reports", icon: "chart" },
      { href: "/dashboard/clearance", label: "Clearance", icon: "check" },
      { href: "/dashboard/insights", label: "AI insights", icon: "spark" },
      { href: "/dashboard/assistant", label: "AI assistant", icon: "chat" },
    ],
  },
  {
    title: "Members",
    items: [
      { href: "/dashboard/requests", label: "Event requests", icon: "send", badge: "requests" },
      { href: "/dashboard/excuses", label: "Excuse letters", icon: "note", badge: "excuses" },
      { href: "/dashboard/members", label: "Members", icon: "users" },
      { href: "/dashboard/announcements", label: "Announcements", icon: "bell" },
    ],
  },
  {
    title: "Manage",
    items: [
      { href: "/dashboard/places", label: "Places", icon: "pin" },
      { href: "/dashboard/equipment", label: "Equipment", icon: "list" },
      { href: "/dashboard/feedback", label: "Feedback", icon: "chat", badge: "feedback" },
      { href: "/dashboard/officers", label: "Officers", icon: "shield", admin: true, badge: "officers" },
      { href: "/dashboard/activity", label: "Activity log", icon: "list", admin: true },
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
      { href: "/member/qr", label: "My QR ID", icon: "scan" },
      { href: "/member/checkin", label: "Check in", icon: "check" },
      { href: "/member/requests", label: "Request an event", icon: "send" },
      { href: "/member/assistant", label: "AI assistant", icon: "spark" },
    ],
  },
  {
    title: "Campus",
    items: [
      { href: "/member/places", label: "Places", icon: "pin" },
      { href: "/member/gallery", label: "Gallery", icon: "globe" },
      { href: "/member/announcements", label: "Announcements", icon: "bell" },
    ],
  },
  {
    title: "My record",
    items: [
      { href: "/member/history", label: "Attendance", icon: "award" },
      { href: "/member/excuses", label: "Excuse letters", icon: "note" },
      { href: "/member/settings", label: "Settings", icon: "sliders" },
    ],
  },
];

export const isActive = (path: string, href: string) =>
  href === "/dashboard" || href === "/member" ? path === href : path === href || path.startsWith(`${href}/`);
