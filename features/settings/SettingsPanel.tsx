"use client";
import PageHead from "@/features/shell/PageHead";
import ProfileForm from "./ProfileForm";
import PreferencesForm from "./PreferencesForm";
import PasswordForm from "./PasswordForm";

export default function SettingsPanel() {
  return (
    <>
      <PageHead title="Settings" note="Make GatePass yours" />
      <div className="ap-grid">
        <section className="ap-panel ap-span-6"><h2>Profile</h2><ProfileForm /></section>
        <section className="ap-panel ap-span-6"><h2>Look and behavior</h2><PreferencesForm /></section>
      </div>
      <div className="ap-grid">
        <section className="ap-panel ap-span-6"><h2>Password</h2><PasswordForm /></section>
      </div>
    </>
  );
}