// @ts-ignore: Next.js processes global CSS imports.
import "../dashboard/dashboard.css";
import AppGate from "@/features/auth/AppGate";
import AppShell from "@/features/shell/AppShell";

export const metadata = { title: "My GatePass" };

export default function MemberLayout({ children }: { children: React.ReactNode }) {
  return (
    <AppGate area="member">
      <AppShell area="member">{children}</AppShell>
    </AppGate>
  );
}
