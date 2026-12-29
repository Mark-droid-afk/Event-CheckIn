"use client";
import Icon from "@/features/ui/Icon";
import { usePrefs } from "@/features/prefs/PrefsProvider";
import GlobalSearch from "./GlobalSearch";
import Bell from "@/features/notifications/Bell";
import SyncBadge from "@/features/checkin/SyncBadge";

export default function Topbar({
  search,
  onMenu,
  onCollapse,
}: {
  search: boolean;
  onMenu: () => void;
  onCollapse: () => void;
}) {
  const { effective, setPrefs } = usePrefs();
  const dark = effective === "dark";

  return (
    <header className="ap-topbar">
      <button className="ap-tool ap-menu-btn" onClick={onMenu} aria-label="Open menu">
        <Icon name="menu" size={20} />
      </button>
      <button className="ap-tool ap-collapse-btn" onClick={onCollapse} aria-label="Collapse or expand the menu">
        <Icon name="menu" size={20} />
      </button>
      {search && <GlobalSearch />}
      <div className="ap-spacer" />
      {search && <SyncBadge />}
      <Bell />
      <button
        className="ap-tool"
        onClick={() => setPrefs({ theme: dark ? "light" : "dark" })}
        aria-label={dark ? "Switch to light mode" : "Switch to dark mode"}
      >
        <Icon name={dark ? "sun" : "moon"} size={20} />
      </button>
    </header>
  );
}
