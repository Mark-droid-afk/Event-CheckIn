"use client";
import Link from "next/link";
import Icon from "@/features/ui/Icon";
import { useCurrentProfile } from "@/features/auth/ProfileContext";
import { avatarColor } from "@/features/auth/avatar";
import { usePrefs } from "@/features/prefs/PrefsProvider";
import GlobalSearch from "./GlobalSearch";

export default function Topbar({ onMenu, onCollapse }: { onMenu: () => void; onCollapse: () => void }) {
  const profile = useCurrentProfile();
  const { effective, setPrefs } = usePrefs();
  const dark = effective === "dark";
  const name = profile.full_name || profile.email;

  return (
    <header className="ap-topbar">
      <button className="ap-tool ap-menu-btn" onClick={onMenu} aria-label="Open menu"><Icon name="menu" size={20} /></button>
      <button className="ap-tool ap-collapse-btn" onClick={onCollapse} aria-label="Collapse or expand the menu"><Icon name="menu" size={20} /></button>
      <GlobalSearch />
      <div className="ap-spacer" />
      <button className="ap-tool" onClick={() => setPrefs({ theme: dark ? "light" : "dark" })} aria-label={dark ? "Switch to light mode" : "Switch to dark mode"}>
        <Icon name={dark ? "sun" : "moon"} size={20} />
      </button>
      <Link href="/dashboard/settings" className="ap-me" aria-label="Your profile and settings" style={{ background: avatarColor(profile.avatar_color) }}>
        {name.charAt(0).toUpperCase()}
      </Link>
    </header>
  );
}