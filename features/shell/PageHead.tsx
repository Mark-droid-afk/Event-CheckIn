"use client";
import { createContext, useContext } from "react";
import Link from "next/link";
import { usePathname } from "next/navigation";
import Icon from "@/features/ui/Icon";
import { useCurrentProfile } from "@/features/auth/ProfileContext";
import { useBadges } from "./Badges";
import { describe } from "./descriptions";
import { SUB_PAGES, labelOf, parentOf } from "./nav";

type Props = { title: string; eyebrow?: string; children?: React.ReactNode };

/** True when a page is shown inside another one, which already has the title. */
export const Embedded = createContext(false);

export default function PageHead({ title, eyebrow, children }: Props) {
  const path = usePathname();
  const embedded = useContext(Embedded);
  const admin = useCurrentProfile().role === "admin";
  const badges = useBadges();
  if (embedded) return children ? <div className="ap-head-actions ap-tab-actions">{children}</div> : null;

  const description = describe(path);
  const parent = parentOf(path);
  const pages = (SUB_PAGES[path] ?? []).filter((p) => !p.admin || admin);
  return (
    <header className="ap-head">
      <div>
        {parent && (
          <Link href={parent} className="ap-back">
            &larr; {labelOf(parent)}
          </Link>
        )}
        {eyebrow && <p className="ap-eyebrow">{eyebrow}</p>}
        <h1>{title}</h1>
        {description && <p className="ap-desc">{description}</p>}
      </div>
      {(children || pages.length > 0) && (
        <div className="ap-head-actions">
          {pages.map((p) => (
            <Link key={p.href} href={p.href} className="btn btn-line ap-sub">
              <Icon name={p.icon} size={18} />
              {p.label}
              {p.badge && badges[p.badge] > 0 && <em className="ap-badge">{badges[p.badge]}</em>}
            </Link>
          ))}
          {children}
        </div>
      )}
    </header>
  );
}
