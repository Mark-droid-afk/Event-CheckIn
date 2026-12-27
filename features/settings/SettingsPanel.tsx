"use client";
import { useState } from "react";
import PageHead from "@/features/shell/PageHead";
import Icon from "@/features/ui/Icon";
import { useCurrentProfile } from "@/features/auth/ProfileContext";
import { avatarColor } from "@/features/auth/avatar";
import ProfileForm from "./ProfileForm";
import AppearanceForm from "./AppearanceForm";
import ScannerForm from "./ScannerForm";
import PasswordForm from "./PasswordForm";

const SECTIONS = [
  { id: "profile", label: "Profile", icon: "users", note: "Your name and avatar", body: ProfileForm },
  { id: "appearance", label: "Appearance", icon: "sun", note: "Theme, colors and spacing", body: AppearanceForm },
  { id: "scanner", label: "Scanner", icon: "scan", note: "Sound and vibration", body: ScannerForm },
  { id: "security", label: "Security", icon: "lock", note: "Change your password", body: PasswordForm },
] as const;

export default function SettingsPanel() {
  const me = useCurrentProfile();
  const [active, setActive] = useState<(typeof SECTIONS)[number]["id"]>("profile");
  const section = SECTIONS.find(s => s.id === active)!;
  const Body = section.body;
  const name = me.full_name || me.nickname || me.email;

  return (
    <>
      <PageHead title="Settings" note="Make GatePass yours" />

      <div className="ap-hero">
        <span className="ap-hero-avatar" style={{ background: avatarColor(me.avatar_color) }} aria-hidden="true">{name.charAt(0).toUpperCase()}</span>
        <div>
          <h2>{name}</h2>
          <p>{me.email}{me.organization && ` · ${me.organization}`}</p>
        </div>
        <span className="ap-hero-role">{me.role}</span>
      </div>

      <div className="ap-settings">
        <div className="ap-settings-menu" role="tablist" aria-label="Settings sections">
          {SECTIONS.map(s => (
            <button key={s.id} role="tab" aria-selected={s.id === active} className={s.id === active ? "on" : ""} onClick={() => setActive(s.id)}>
              <Icon name={s.icon} size={20} />
              <span><b>{s.label}</b><small>{s.note}</small></span>
            </button>
          ))}
        </div>
        <section className="ap-panel ap-settings-body" role="tabpanel">
          <h2>{section.label}</h2>
          <Body />
        </section>
      </div>
    </>
  );
}
