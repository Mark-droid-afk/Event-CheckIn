"use client";
import { useEffect } from "react";
import { useRouter } from "next/navigation";
import { db } from "@/lib/supabase";
import { PrefsProvider } from "@/features/prefs/PrefsProvider";
import { ShellSkeleton } from "@/features/shell/Skeleton";
import { useProfile } from "./useProfile";
import { ProfileProvider } from "./ProfileContext";

/** Only signed-in, approved people get past this. Everyone else is sent away or told to wait. */
export default function AppGate({ children }: { children: React.ReactNode }) {
  const state = useProfile();
  const router = useRouter();

  useEffect(() => { if (state.status === "out") router.replace("/login"); }, [state.status, router]);

  if (state.status !== "ready") return <ShellSkeleton />;

  if (state.profile.role === "pending") {
    return (
      <div className="ap-gate">
        <div className="ap-gate-card">
          <h1>Waiting for approval</h1>
          <p>Your account is created. An admin needs to approve it before you can use GatePass.</p>
          <div className="ap-row"><button className="btn dark" onClick={() => db.auth.signOut()}>Sign out</button></div>
        </div>
      </div>
    );
  }
  return (
    <ProfileProvider value={{ profile: state.profile, reload: state.reload }}>
      <PrefsProvider>{children}</PrefsProvider>
    </ProfileProvider>
  );
}