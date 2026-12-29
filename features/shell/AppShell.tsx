"use client";
import { useEffect, useState } from "react";
import { usePathname } from "next/navigation";
import { usePrefs } from "@/features/prefs/PrefsProvider";
import ChatWidget from "@/features/ai/ChatWidget";
import { BadgeProvider } from "./Badges";
import Sidebar from "./Sidebar";
import Topbar from "./Topbar";
import BottomBar from "./BottomBar";
import { ConfirmProvider } from "@/features/ui/ConfirmProvider";
import Modal from "@/features/ui/Modal";
import { useIdleSignOut } from "./useIdleSignOut";
import type { Area } from "./nav";

export default function AppShell({ children, area = "staff" }: { children: React.ReactNode; area?: Area }) {
  const { prefs, effective } = usePrefs();
  const path = usePathname();
  const [open, setOpen] = useState(false);
  const [collapsed, setCollapsed] = useState(false);
  const idle = useIdleSignOut(!path.endsWith("/live")); // a projector screen must stay on

  useEffect(() => {
    setOpen(false);
  }, [path]);
  useEffect(() => {
    try {
      setCollapsed(localStorage.getItem("gp-side") === "1");
    } catch {}
  }, []);
  const toggleCollapsed = () => {
    const next = !collapsed;
    setCollapsed(next);
    try {
      localStorage.setItem("gp-side", next ? "1" : "0");
    } catch {}
  };

  const colors = { "--ap-accent": prefs.accent, "--ap-hot": prefs.hot, "--ap-cool": prefs.cool } as React.CSSProperties;

  return (
    <div
      className={`ap-root ${prefs.density}`}
      data-theme={effective}
      data-motion={prefs.motion ? "on" : "off"}
      style={colors}
    >
      <ConfirmProvider>
        <BadgeProvider enabled={area === "staff"}>
          <Sidebar area={area} collapsed={collapsed} open={open} onClose={() => setOpen(false)} />
          {open && <button className="ap-scrim" aria-label="Close menu" onClick={() => setOpen(false)} />}
          <div className="ap-main">
            <Topbar search={area === "staff"} onMenu={() => setOpen(true)} onCollapse={toggleCollapsed} />
            <div className="ap-content">{children}</div>
          </div>
          <BottomBar area={area} />
          {!path.endsWith("/live") && <ChatWidget area={area} />}
          {idle.left !== null && (
            <Modal title="Are you still there?" onClose={idle.stay}>
              <p>For your safety you will be signed out in {idle.left} seconds.</p>
              <div className="ap-modal-actions">
                <button type="button" className="btn dark" onClick={idle.stay}>
                  Stay signed in
                </button>
              </div>
            </Modal>
          )}
        </BadgeProvider>
      </ConfirmProvider>
    </div>
  );
}
