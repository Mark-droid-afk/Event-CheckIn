"use client";
import Link from "next/link";
import Image from "next/image";
import { usePathname } from "next/navigation";

// Fill these in. Anything left empty is simply not shown.
const CONTACT = { email: "", location: "", facebook: "", instagram: "" };

const cols: [string, [string, string][]][] = [
  [
    "Product",
    [
      ["Features", "/#features"],
      ["Feedback", "/feedback"],
      ["Dashboard", "/dashboard"],
    ],
  ],
  [
    "Account",
    [
      ["Log in", "/login"],
      ["Create account", "/signup"],
      ["Forgot password", "/forgot-password"],
    ],
  ],
  [
    "Company",
    [
      ["Home", "/"],
      ["About us", "/about"],
    ],
  ],
];
const svg = {
  width: 20,
  height: 20,
  viewBox: "0 0 24 24",
  fill: "none",
  stroke: "currentColor",
  strokeWidth: 2,
  strokeLinecap: "round",
  strokeLinejoin: "round",
  "aria-hidden": true,
} as const;

export default function Footer() {
  const path = usePathname();
  if (["/login", "/signup", "/forgot-password", "/reset-password"].includes(path)) return null;
  const hasContact = CONTACT.email || CONTACT.location;
  return (
    <footer className="footer">
      <div className="inner">
        <div className="foot-top">
          <div>
            <Link href="/" className="foot-brand" aria-label="GatePass home">
              <Image src="/logo.png" alt="" width={64} height={64} />
              <b>
                Gate<span>Pass</span>
              </b>
            </Link>
            <p className="foot-tag">Scan · Check in · Enjoy</p>
          </div>
          <div className="socials">
            {CONTACT.facebook && (
              <a href={CONTACT.facebook} target="_blank" rel="noopener noreferrer" aria-label="Facebook">
                <svg {...svg}>
                  <path d="M14 8h3V4h-3a4 4 0 00-4 4v2H7v4h3v8h4v-8h3l1-4h-4V8z" />
                </svg>
              </a>
            )}
            {CONTACT.instagram && (
              <a href={CONTACT.instagram} target="_blank" rel="noopener noreferrer" aria-label="Instagram">
                <svg {...svg}>
                  <rect x="3" y="3" width="18" height="18" rx="5" />
                  <circle cx="12" cy="12" r="4" />
                  <path d="M17.5 6.5h.01" />
                </svg>
              </a>
            )}
            {CONTACT.email && (
              <a href={`mailto:${CONTACT.email}`} aria-label="Email">
                <svg {...svg}>
                  <rect x="3" y="5" width="18" height="14" rx="2" />
                  <path d="M3 7l9 6 9-6" />
                </svg>
              </a>
            )}
          </div>
        </div>
        <div className="foot-cols">
          {cols.map(([title, links]) => (
            <div key={title}>
              <h4>{title}</h4>
              {links.map(([t, h]) => (
                <Link key={t} href={h}>
                  {t}
                </Link>
              ))}
            </div>
          ))}
          {hasContact && (
            <div>
              <h4>Contact</h4>
              {CONTACT.email && <a href={`mailto:${CONTACT.email}`}>{CONTACT.email}</a>}
              {CONTACT.location && <p>{CONTACT.location}</p>}
            </div>
          )}
        </div>
        <div className="foot-bottom">
          <span>© {new Date().getFullYear()} GatePass. All rights reserved.</span>
          <span>Attendee data is visible only to approved officers.</span>
        </div>
      </div>
    </footer>
  );
}
