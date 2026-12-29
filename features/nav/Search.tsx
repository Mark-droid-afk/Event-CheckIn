"use client";
import { useEffect, useRef, useState } from "react";
import Link from "next/link";
import { useRouter } from "next/navigation";

// label, link, extra words people might type
const PAGES = [
  ["Features", "/features", "qr scan ticket live count csv walk-in"],
  ["How it works", "/how-it-works", "create share scan export steps"],
  ["Event types", "/event-types", "assemblies seminars org activities workshops"],
  ["FAQ", "/faq", "questions help app import officers"],
  ["About us", "/about", "gatepass team"],
  ["Feedback", "/feedback", "review rating comment share opinion send"],
  ["Sign in", "/login", "login account officer"],
  ["Create account", "/signup", "register signup"],
];

export default function Search({ signedIn = false }: { signedIn?: boolean }) {
  const router = useRouter();
  const [open, setOpen] = useState(false);
  const [text, setText] = useState("");
  const box = useRef<HTMLDivElement>(null);
  const input = useRef<HTMLInputElement>(null);

  const q = text.trim().toLowerCase();
  const pages = signedIn ? PAGES.filter(([, href]) => href !== "/login" && href !== "/signup") : PAGES;
  const results = q ? pages.filter(([label, , words]) => `${label} ${words}`.toLowerCase().includes(q)) : [];
  const close = () => {
    setOpen(false);
    setText("");
  };

  useEffect(() => {
    if (!open) return;
    input.current?.focus();
    const outside = (e: MouseEvent) => {
      if (!box.current?.contains(e.target as Node)) close();
    };
    document.addEventListener("mousedown", outside);
    return () => document.removeEventListener("mousedown", outside);
  }, [open]);

  return (
    <div ref={box} className={`search ${open ? "open" : ""}`}>
      <input
        ref={input}
        type="search"
        aria-label="Search the site"
        placeholder="Search"
        value={text}
        onClick={(e) => e.stopPropagation()}
        onChange={(e) => setText(e.target.value)}
        onKeyDown={(e) => {
          if (e.key === "Escape") close();
          if (e.key === "Enter" && results[0]) {
            router.push(results[0][1]);
            close();
          }
        }}
      />
      <button
        type="button"
        className="search-btn"
        aria-label={open ? "Close search" : "Open search"}
        aria-expanded={open}
        onClick={(e) => {
          e.stopPropagation();
          if (open) close();
          else setOpen(true);
        }}
      >
        <svg
          width="20"
          height="20"
          viewBox="0 0 24 24"
          fill="none"
          stroke="currentColor"
          strokeWidth="2.5"
          strokeLinecap="round"
          aria-hidden="true"
        >
          {open ? (
            <path d="M6 6l12 12M18 6L6 18" />
          ) : (
            <>
              <circle cx="11" cy="11" r="7" />
              <path d="M20 20l-4-4" />
            </>
          )}
        </svg>
      </button>
      {open && q && (
        <div className="search-results">
          {results.length ? (
            results.map(([label, href]) => (
              <Link key={href} href={href} onClick={close}>
                {label}
              </Link>
            ))
          ) : (
            <p>No matches. Try “ticket” or “FAQ”.</p>
          )}
        </div>
      )}
    </div>
  );
}
