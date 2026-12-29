"use client";
import { usePathname } from "next/navigation";
import { describe } from "./descriptions";

type Props = { title: string; eyebrow?: string; children?: React.ReactNode };

export default function PageHead({ title, eyebrow, children }: Props) {
  const description = describe(usePathname());
  return (
    <header className="ap-head">
      <div>
        {eyebrow && <p className="ap-eyebrow">{eyebrow}</p>}
        <h1>{title}</h1>
        {description && <p className="ap-desc">{description}</p>}
      </div>
      {children && <div className="ap-head-actions">{children}</div>}
    </header>
  );
}
