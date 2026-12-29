"use client";
export default function AuthLink({
  href,
  exit,
  children,
}: {
  href: string;
  exit: "left" | "right" | "fade";
  children: React.ReactNode;
}) {
  const dir = exit === "right" ? "ltr" : exit === "left" ? "rtl" : "up";
  return (
    <a
      href={href}
      onClick={(e) => {
        if (e.metaKey || e.ctrlKey || e.shiftKey || e.button !== 0) return;
        e.preventDefault();
        window.dispatchEvent(new CustomEvent("wipe-go", { detail: { href, dir } }));
      }}
    >
      {children}
    </a>
  );
}
