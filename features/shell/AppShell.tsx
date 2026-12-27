"use client";
import { useEffect, useState } from "react";
import { usePathname } from "next/navigation";
import { usePrefs } from "@/features/prefs/PrefsProvider";
import Sidebar from "./Sidebar";
import Topbar from "./Topbar";
import BottomBar from "./BottomBar";
import { useIdleSignOut } from "./useIdleSignOut";

export default function AppShell({ children }: { children: React.ReactNode }) {
  const { prefs, effective } = usePrefs();
  const path = usePathname();
  const [open, setOpen] = useState(false);
  const [collapsed, setCollapsed] = useState(false);
  useIdleSignOut(!path.endsWith("/live")); // a projector screen must stay on

  useEffect(() => { setOpen(false); }, [path]);
  useEffect(() => { try { setCollapsed(localStorage.getItem("gp-side") === "1"); } catch {} }, []);
  const toggleCollapsed = () => {
    const next = !collapsed;
    setCollapsed(next);
    try { localStorage.setItem("gp-side", next ? "1" : "0"); } catch {}
  };

  const colors = { "--ap-accent": prefs.accent, "--ap-hot": prefs.hot, "--ap-cool": prefs.cool } as React.CSSProperties;

  return (
    <div className={`ap-root ${prefs.density}`} data-theme={effective} data-motion={prefs.motion ? "on" : "off"} style={colors}>
      <Sidebar collapsed={collapsed} open={open} onClose={() => setOpen(false)} />
      {open && <button className="ap-scrim" aria-label="Close menu" onClick={() => setOpen(false)} />}
      <div className="ap-main">
        <Topbar onMenu={() => setOpen(true)} onCollapse={toggleCollapsed} />
        <div className="ap-content">{children}</div>
      </div>
      <BottomBar />
    </div>
  );
}