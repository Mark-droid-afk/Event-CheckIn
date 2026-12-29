"use client";
import { useEffect, useState } from "react";
import Modal from "@/features/ui/Modal";
import { useLive } from "@/features/live/useLive";
import { useRouter } from "next/navigation";
import { signOutWithWipe } from "./signOut";
import { PrefsProvider } from "@/features/prefs/PrefsProvider";
import { ShellSkeleton } from "@/features/shell/Skeleton";
import { useProfile } from "./useProfile";
import "@/features/live/cache"; // start watching the session before any page loads
import { ProfileProvider } from "./ProfileContext";

/** Only signed-in, approved people get past this. Everyone else is sent away or told to wait. */
export default function AppGate({
  children,
  area = "staff",
}: {
  children: React.ReactNode;
  area?: "staff" | "member";
}) {
  const state = useProfile();
  const router = useRouter();
  const [leaving, setLeaving] = useState(false);
  // approval and role changes show up without a reload
  useLive(["profiles"], () => {
    if (state.status === "ready") state.reload();
  });

  useEffect(() => {
    if (state.status === "out") router.replace("/login");
  }, [state.status, router]);

  // members have their own pages; officers may look at both
  const wrongArea = state.status === "ready" && area === "staff" && state.profile.role === "member";
  useEffect(() => {
    if (wrongArea) router.replace("/member");
  }, [wrongArea, router]);

  if (state.status !== "ready" || wrongArea) return <ShellSkeleton />;

  if (state.profile.role === "pending") {
    return (
      <div className="ap-gate">
        <div className="ap-gate-card">
          <h1>Waiting for approval</h1>
          <p>Your account is created. An admin needs to approve it before you can use GatePass.</p>
          <div className="ap-row">
            <button className="btn dark" onClick={() => setLeaving(true)}>
              Sign out
            </button>
          </div>
        </div>
        {leaving && (
          <Modal title="Sign out?" onClose={() => setLeaving(false)}>
            <p>You will need to log in again to check your approval.</p>
            <div className="ap-modal-actions">
              <button className="btn btn-line" onClick={() => setLeaving(false)}>
                Cancel
              </button>
              <button className="btn dark" onClick={signOutWithWipe}>
                Sign out
              </button>
            </div>
          </Modal>
        )}
      </div>
    );
  }
  return (
    <ProfileProvider value={{ profile: state.profile, reload: state.reload }}>
      <PrefsProvider>{children}</PrefsProvider>
    </ProfileProvider>
  );
}
