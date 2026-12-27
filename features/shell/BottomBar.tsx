"use client";
import Link from "next/link";
import { usePathname } from "next/navigation";
import Icon from "@/features/ui/Icon";
import { isActive } from "./nav";

const ITEMS = [["/dashboard", "Overview", "grid"], ["/dashboard/events", "Events", "calendar"], ["/dashboard/scan", "Scan", "scan"]] as const;

/** Phone only: the three most used pages within thumb reach. */
export default function BottomBar() {
  const path = usePathname();
  return (
    <div className="ap-bottom" role="navigation" aria-label="Quick menu">
      {ITEMS.map(([href, label, icon]) => (
        <Link key={href} href={href} className={isActive(path, href) ? "on" : ""}><Icon name={icon} size={22} />{label}</Link>
      ))}
    </div>
  );
}
