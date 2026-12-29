"use client";
import Link from "next/link";
import { usePathname } from "next/navigation";
import Icon from "@/features/ui/Icon";
import { isActive, type Area } from "./nav";

const ITEMS = {
  staff: [
    ["/dashboard", "Overview", "grid"],
    ["/dashboard/events", "Events", "calendar"],
    ["/dashboard/scan", "Scan", "scan"],
  ],
  member: [
    ["/member", "Home", "home"],
    ["/member/events", "Join", "calendar"],
    ["/member/tickets", "Tickets", "ticket"],
  ],
} as const;

/** Phone only: the three most used pages within thumb reach. */
export default function BottomBar({ area }: { area: Area }) {
  const path = usePathname();
  return (
    <div className="ap-bottom" role="navigation" aria-label="Quick menu">
      {ITEMS[area].map(([href, label, icon]) => (
        <Link key={href} href={href} className={isActive(path, href) ? "on" : ""}>
          <Icon name={icon} size={22} />
          {label}
        </Link>
      ))}
    </div>
  );
}
